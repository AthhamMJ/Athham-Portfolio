import { NextResponse } from 'next/server';
import { isAdminPasswordConfigured, isRequestAuthenticated } from '@/lib/auth';
import { isBlobConnected } from '@/lib/blob-storage';

export async function GET() {
  const authenticated = await isRequestAuthenticated();
  const configured = isAdminPasswordConfigured();
  return NextResponse.json(
    {
      authenticated,
      configured,
      usesEnvPassword: configured,
      blobConnected: isBlobConnected(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
