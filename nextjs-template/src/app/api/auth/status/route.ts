import { NextResponse } from 'next/server';
import { isAdminPasswordConfigured, isRequestAuthenticated } from '@/lib/auth';
import { getBlobUploadMode, isBlobConnected } from '@/lib/blob-storage';

export async function GET() {
  const authenticated = await isRequestAuthenticated();
  const configured = isAdminPasswordConfigured();
  return NextResponse.json(
    {
      authenticated,
      configured,
      usesEnvPassword: configured,
      blobConnected: isBlobConnected(),
      blobUploadMode: getBlobUploadMode(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
