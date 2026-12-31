import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { del, list, put, type ListBlobResultBlob } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { portfolioSchema, type PortfolioData } from './src/lib/schema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const COOKIE_NAME = 'portfolio_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const CONFIG_PREFIX = 'config/portfolio-';
const KEEP_LAST_CONFIGS = 5;

const SESSION_SECRET =
  process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16
    ? process.env.AUTH_SECRET
    : crypto.randomBytes(32).toString('hex');

// First-run fallback hash stored in memory only when ADMIN_PASSWORD is unset.
// A configured process.env.ADMIN_PASSWORD always overrides this.
let claimedPasswordHash: string | null = null;

// In-memory rate limit buckets per client IP
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 8;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function loadSeedData(): PortfolioData {
  const seedPath = path.resolve(__dirname, 'data/default-portfolio.json');
  const raw = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));
  return portfolioSchema.parse(raw);
}

const SEED_DATA: PortfolioData = loadSeedData();

function isBlobConfigured(): boolean {
  const hasToken = Boolean(
    process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim(),
  );
  const hasOidc = Boolean(
    process.env.BLOB_STORE_ID &&
      process.env.BLOB_STORE_ID.trim() &&
      process.env.VERCEL_OIDC_TOKEN &&
      process.env.VERCEL_OIDC_TOKEN.trim(),
  );
  return hasToken || hasOidc;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function constantTimeCompare(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyAdminPassword(candidate: string): boolean {
  const envPass = process.env.ADMIN_PASSWORD;
  if (envPass && envPass.length > 0) {
    return constantTimeCompare(candidate, envPass);
  }
  if (claimedPasswordHash) {
    return verifyPasswordHash(candidate, claimedPasswordHash);
  }
  return false;
}

function createSessionToken(): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', iat: now, exp: now + SESSION_TTL_SECONDS }),
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const name = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      map[name] = decodeURIComponent(val);
    } catch {
      map[name] = val;
    }
  }
  return map;
}

function isAuthenticated(req: Request): boolean {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!constantTimeCompare(providedSig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    const now = Math.floor(Date.now() / 1000);
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > now;
  } catch {
    return false;
  }
}

function setSessionCookie(res: Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${SESSION_TTL_SECONDS}`,
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0`,
  );
}

function hasValidCsrf(req: Request): boolean {
  const customHeader = req.headers['x-requested-with'];
  if (typeof customHeader === 'string' && customHeader === 'portfolio-admin') {
    return true;
  }
  const origin = req.headers.origin;
  const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.host;
  if (!origin || !host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

function checkRateLimit(req: Request): { allowed: boolean; retryAfterSeconds: number } {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

function clearRateLimit(req: Request): void {
  rateBuckets.delete(req.ip || 'unknown');
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!hasValidCsrf(req)) {
    res.status(403).json({ error: 'Invalid request origin' });
    return;
  }
  if (!isAuthenticated(req)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

async function listAllConfigBlobs(): Promise<ListBlobResultBlob[]> {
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
    const tsA = new Date(a.uploadedAt).getTime();
    const tsB = new Date(b.uploadedAt).getTime();
    if (tsB !== tsA) return tsB - tsA;
    return b.pathname.localeCompare(a.pathname);
  });
}

async function readPortfolioFromStorage(): Promise<{
  data: PortfolioData;
  source: 'blob' | 'seed';
  updatedAt: string | null;
}> {
  if (!isBlobConfigured()) {
    return { data: SEED_DATA, source: 'seed', updatedAt: null };
  }

  try {
    const blobs = await listAllConfigBlobs();
    if (blobs.length === 0) {
      return { data: SEED_DATA, source: 'seed', updatedAt: null };
    }
    const latest = blobs[0];
    const response = await fetch(latest.url, { cache: 'no-store' });
    if (!response.ok) {
      return { data: SEED_DATA, source: 'seed', updatedAt: null };
    }
    const json = await response.json();
    const parsed = portfolioSchema.safeParse(json);
    if (!parsed.success) {
      return { data: SEED_DATA, source: 'seed', updatedAt: null };
    }
    return {
      data: parsed.data,
      source: 'blob',
      updatedAt: new Date(latest.uploadedAt).toISOString(),
    };
  } catch {
    return { data: SEED_DATA, source: 'seed', updatedAt: null };
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  // Public read endpoint
  app.get('/api/portfolio', async (_req: Request, res: Response) => {
    const result = await readPortfolioFromStorage();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ...result,
      blobConnected: isBlobConfigured(),
    });
  });

  // Auth status endpoint
  app.get('/api/auth/status', (req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      authenticated: isAuthenticated(req),
      configured: envConfigured || Boolean(claimedPasswordHash),
      usesEnvPassword: envConfigured,
      blobConnected: isBlobConfigured(),
    });
  });

  // First-run setup (only active when ADMIN_PASSWORD env var is unset and unclaimed)
  app.post('/api/auth/setup', (req: Request, res: Response) => {
    if (!hasValidCsrf(req)) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }
    const envConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0);
    if (envConfigured || claimedPasswordHash) {
      res.status(403).json({ error: 'Admin password is already configured' });
      return;
    }
    const limit = checkRateLimit(req);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({ error: 'Too many attempts. Try again later.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    claimedPasswordHash = hashPassword(password);
    clearRateLimit(req);
    setSessionCookie(res, createSessionToken());
    res.json({ authenticated: true, configured: true });
  });

  // Login endpoint
  app.post('/api/auth/login', (req: Request, res: Response) => {
    if (!hasValidCsrf(req)) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }
    const limit = checkRateLimit(req);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({ error: 'Too many failed login attempts. Try again later.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }
    const envConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0);
    if (!envConfigured && !claimedPasswordHash) {
      res.status(400).json({ error: 'No admin password configured yet.' });
      return;
    }
    if (!verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }
    clearRateLimit(req);
    setSessionCookie(res, createSessionToken());
    res.json({ authenticated: true });
  });

  // Logout endpoint
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    if (!hasValidCsrf(req)) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }
    clearSessionCookie(res);
    res.json({ authenticated: false });
  });

  // Authenticated write endpoint: saves immutable config/portfolio-<timestamp>.json and keeps last 5
  app.put('/api/portfolio', requireAdmin, async (req: Request, res: Response) => {
    if (!isBlobConfigured()) {
      res.status(503).json({
        error: 'Connect Blob to save',
        blobConnected: false,
      });
      return;
    }

    const parsed = portfolioSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid portfolio data',
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }

    try {
      const timestamp = Date.now();
      const pathname = `${CONFIG_PREFIX}${timestamp}.json`;
      const saved = await put(pathname, JSON.stringify(parsed.data, null, 2), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
      });

      const blobs = await listAllConfigBlobs();
      const toDelete = blobs.slice(KEEP_LAST_CONFIGS).map((b) => b.url);
      if (toDelete.length > 0) {
        await del(toDelete);
      }

      res.json({
        ok: true,
        url: saved.url,
        pathname: saved.pathname,
        updatedAt: new Date(timestamp).toISOString(),
        data: parsed.data,
      });
    } catch {
      res.status(500).json({ error: 'Failed to save portfolio to Vercel Blob.' });
    }
  });

  // Authenticated Vercel Blob client upload token route
  app.post('/api/upload', requireAdmin, async (req: Request, res: Response) => {
    if (!isBlobConfigured()) {
      res.status(503).json({ error: 'Connect Blob to save' });
      return;
    }

    const body = req.body as HandleUploadBody;
    try {
      const jsonResponse = await handleUpload({
        body,
        request: req,
        onBeforeGenerateToken: async () => {
          return {
            allowedContentTypes: ALLOWED_UPLOAD_TYPES,
            maximumSizeInBytes: MAX_UPLOAD_BYTES,
            addRandomSuffix: true,
          };
        },
        onUploadCompleted: async () => {
          // Saving is handled explicitly by the admin form submission.
        },
      });
      res.json(jsonResponse);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Upload authorization failed.',
      });
    }
  });

  // Reject unknown API routes with JSON 404
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
