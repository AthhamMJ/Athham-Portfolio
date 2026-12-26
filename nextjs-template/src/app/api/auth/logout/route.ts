import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_OPTIONS, verifySameOrigin } from '@/lib/auth';

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set({
    ...SESSION_COOKIE_OPTIONS,
    value: '',
    maxAge: 0,
  });
  return response;
}
