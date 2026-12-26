import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { portfolioSchema } from '@root/src/lib/schema';
import { isRequestAuthenticated, verifySameOrigin } from '@/lib/auth';
import {
  PORTFOLIO_CACHE_TAG,
  getPortfolio,
  isBlobConnected,
  savePortfolioToBlob,
} from '@/lib/blob-storage';

export async function GET() {
  const data = await getPortfolio();
  return NextResponse.json(
    {
      data,
      blobConnected: isBlobConnected(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function PUT(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const authenticated = await isRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isBlobConnected()) {
    return NextResponse.json(
      { error: 'Connect Blob to save', blobConnected: false },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = portfolioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed',
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const saved = await savePortfolioToBlob(parsed.data);
    // Next.js 16 profile-based immediate expiration in a Route Handler
    revalidateTag(PORTFOLIO_CACHE_TAG, { expire: 0 });
    return NextResponse.json({
      ok: true,
      ...saved,
      data: parsed.data,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to save portfolio.' },
      { status: 500 },
    );
  }
}
