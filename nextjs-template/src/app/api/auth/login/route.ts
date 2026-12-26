import { NextResponse, type NextRequest } from 'next/server';
import {
  SESSION_COOKIE_OPTIONS,
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientIp,
  isAdminPasswordConfigured,
  signSessionToken,
  verifyPassword,
  verifySameOrigin,
} from '@/lib/auth';

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  if (!isAdminPasswordConfigured()) {
    return NextResponse.json(
      { error: 'ADMIN_PASSWORD is not configured on the server.' },
      { status: 500 },
    );
  }

  const ip = getClientIp(request);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many failed login attempts. Try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  let body: { password?: unknown } = {};
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) {
    return NextResponse.json({ error: 'Password is required.' }, { status: 400 });
  }

  if (!verifyPassword(password)) {
    return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
  }

  clearLoginRateLimit(ip);
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set({
    ...SESSION_COOKIE_OPTIONS,
    value: signSessionToken(),
  });
  return response;
}
