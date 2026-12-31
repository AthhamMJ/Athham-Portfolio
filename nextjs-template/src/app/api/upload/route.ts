import { put } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse, type NextRequest } from 'next/server';
import { isRequestAuthenticated, verifySameOrigin } from '@/lib/auth';
import { hasReadWriteToken, isBlobConnected } from '@/lib/blob-storage';

const ALLOWED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_SERVER_UPLOAD_BYTES = 4.5 * 1024 * 1024;

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80);
  return cleaned || 'upload';
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  // Authenticate strictly before issuing any upload token or accepting file bytes.
  const authenticated = await isRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isBlobConnected()) {
    return NextResponse.json({ error: 'Connect Blob to save' }, { status: 503 });
  }

  const contentType = request.headers.get('content-type') || '';

  // OIDC-compatible server upload fallback when BLOB_READ_WRITE_TOKEN is not set.
  if (contentType.startsWith('multipart/form-data')) {
    try {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
      }
      if (!ALLOWED_CONTENT_TYPES.includes(file.type)) {
        return NextResponse.json(
          { error: 'Only JPG, PNG, and WebP images are allowed.' },
          { status: 400 },
        );
      }
      if (file.size > MAX_SERVER_UPLOAD_BYTES) {
        return NextResponse.json(
          {
            error:
              'Images over 4.5 MB require BLOB_READ_WRITE_TOKEN for direct client uploads.',
          },
          { status: 413 },
        );
      }

      const blob = await put(sanitizeFilename(file.name), file, {
        access: 'public',
        contentType: file.type,
        addRandomSuffix: true,
      });

      return NextResponse.json({ url: blob.url, pathname: blob.pathname });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Upload failed' },
        { status: 500 },
      );
    }
  }

  if (!hasReadWriteToken()) {
    return NextResponse.json(
      {
        error:
          'Direct client uploads require BLOB_READ_WRITE_TOKEN. Refresh /admin to use OIDC upload mode.',
      },
      { status: 400 },
    );
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: 'Invalid upload request body' }, { status: 400 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_SIZE_BYTES,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // Explicit Save button in /admin persists the returned Blob URL.
      },
    });
    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 400 },
    );
  }
}
