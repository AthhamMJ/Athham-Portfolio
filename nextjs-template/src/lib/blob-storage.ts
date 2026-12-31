import { cacheTag } from 'next/cache';
import { del, list, put, type ListBlobResultBlob } from '@vercel/blob';
import rawDefaultPortfolio from '../../data/default-portfolio.json';
import { portfolioSchema, type PortfolioData } from '@/lib/schema';

export const PORTFOLIO_CACHE_TAG = 'portfolio';
const CONFIG_PREFIX = 'config/portfolio-';
const KEEP_LAST_CONFIGS = 5;

export function hasReadWriteToken(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim());
}

export function isBlobConnected(): boolean {
  const hasOidc = Boolean(
    process.env.BLOB_STORE_ID &&
      process.env.BLOB_STORE_ID.trim() &&
      process.env.VERCEL_OIDC_TOKEN &&
      process.env.VERCEL_OIDC_TOKEN.trim(),
  );
  return hasReadWriteToken() || hasOidc;
}

export function getBlobUploadMode(): 'client' | 'server' | 'none' {
  if (hasReadWriteToken()) return 'client';
  if (isBlobConnected()) return 'server';
  return 'none';
}

export function getSeedPortfolio(): PortfolioData {
  return portfolioSchema.parse(rawDefaultPortfolio);
}

export async function listConfigBlobs(): Promise<ListBlobResultBlob[]> {
  const all: ListBlobResultBlob[] = [];
  let cursor: string | undefined;

  do {
    const page = await list({
      prefix: CONFIG_PREFIX,
      limit: 1000,
      cursor,
    });
    all.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  return all.sort((a, b) => {
    const timeDiff = new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
    if (timeDiff !== 0) return timeDiff;
    return b.pathname.localeCompare(a.pathname);
  });
}

export async function getPortfolio(): Promise<PortfolioData> {
  'use cache';
  cacheTag(PORTFOLIO_CACHE_TAG);

  if (!isBlobConnected()) {
    return getSeedPortfolio();
  }

  try {
    const blobs = await listConfigBlobs();
    if (blobs.length === 0) {
      return getSeedPortfolio();
    }

    const latest = blobs[0];
    const response = await fetch(latest.url, { cache: 'no-store' });
    if (!response.ok) {
      return getSeedPortfolio();
    }

    const json = await response.json();
    const parsed = portfolioSchema.safeParse(json);
    if (!parsed.success) {
      return getSeedPortfolio();
    }

    return parsed.data;
  } catch {
    return getSeedPortfolio();
  }
}

export async function savePortfolioToBlob(data: PortfolioData): Promise<{
  url: string;
  pathname: string;
  updatedAt: string;
}> {
  if (!isBlobConnected()) {
    throw new Error('Connect Blob to save');
  }

  const validated = portfolioSchema.parse(data);
  const timestamp = Date.now();
  const pathname = `${CONFIG_PREFIX}${timestamp}.json`;

  // Always write a new versioned file — never overwrite.
  const result = await put(pathname, JSON.stringify(validated, null, 2), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
  });

  // Retain only the newest 5 snapshots.
  const blobs = await listConfigBlobs();
  const obsoleteUrls = blobs.slice(KEEP_LAST_CONFIGS).map((blob) => blob.url);
  if (obsoleteUrls.length > 0) {
    await del(obsoleteUrls);
  }

  return {
    url: result.url,
    pathname: result.pathname,
    updatedAt: new Date(timestamp).toISOString(),
  };
}
