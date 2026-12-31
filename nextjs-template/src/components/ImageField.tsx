'use client';
import { useRef, useState, type DragEvent } from 'react';
import { upload } from '@vercel/blob/client';
import { RotateCcw, Upload } from 'lucide-react';
import { sanitizeImageSrc } from '../lib/defaultData';

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface ImageFieldProps {
  label: string;
  value: string;
  placeholderUrl: string;
  blobConnected: boolean;
  uploadMode?: 'client' | 'server' | 'none';
  onChange: (nextUrl: string) => void;
  aspect?: 'portrait' | 'landscape' | 'square';
}

export function ImageField({
  label,
  value,
  placeholderUrl,
  blobConnected,
  uploadMode = 'client',
  onChange,
  aspect = 'landscape',
}: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  async function processFile(file: File) {
    setMessage(null);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setMessage({ type: 'error', text: 'Only JPG, PNG, and WebP images are allowed.' });
      return;
    }
    if (file.size > MAX_BYTES) {
      setMessage({ type: 'error', text: 'Image must be 10 MB or smaller.' });
      return;
    }

    if (!blobConnected) {
      // Allow local previewing inside the admin editor even when Blob is not connected.
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onChange(reader.result);
          setMessage({
            type: 'info',
            text: 'Preview only — connect Blob to save uploaded images.',
          });
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    setUploading(true);
    try {
      if (uploadMode === 'server') {
        if (file.size > 4.5 * 1024 * 1024) {
          throw new Error(
            'Images over 4.5 MB require BLOB_READ_WRITE_TOKEN for direct client uploads.',
          );
        }
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/upload', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'X-Requested-With': 'portfolio-admin' },
          body: formData,
        });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) {
          throw new Error(json.error || 'Upload failed.');
        }
        onChange(json.url);
      } else {
        const result = await upload(file.name, file, {
          access: 'public',
          handleUploadUrl: '/api/upload',
          clientPayload: JSON.stringify({ field: label }),
        });
        onChange(result.url);
      }
      setMessage({ type: 'info', text: 'Uploaded. Click Save to publish changes.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Upload failed.',
      });
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  const thumbClass =
    aspect === 'portrait'
      ? 'w-20 h-24 object-contain bg-[#0A0A0A]'
      : aspect === 'square'
        ? 'w-16 h-16 object-contain bg-[#0A0A0A]'
        : 'w-28 aspect-[16/10] object-cover bg-[#0A0A0A]';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#D4D4D4]">{label}</label>
        {value !== placeholderUrl && (
          <button
            type="button"
            onClick={() => {
              setMessage(null);
              onChange(placeholderUrl);
            }}
            className="inline-flex items-center gap-1 text-xs text-[#A3A3A3] hover:text-[#F5F5F5] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Revert to placeholder</span>
          </button>
        )}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-xl border border-dashed p-3 transition-colors ${
          dragging
            ? 'border-[var(--accent)] bg-[var(--accent-tint-bg)]'
            : 'border-[#333333] bg-[#0E0E0E]'
        }`}
      >
        <div className="rounded-lg overflow-hidden border border-[#262626] shrink-0">
          <img
            src={sanitizeImageSrc(value, placeholderUrl)}
            alt={label}
            className={thumbClass}
          />
        </div>

        <div className="flex-1 min-w-0 space-y-2 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-[var(--accent-border)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Replace image'}</span>
            </button>
            <span className="text-[11px] text-[#737373]">
              Drop JPG, PNG, or WebP (max 10 MB)
            </span>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void processFile(file);
              }
              e.target.value = '';
            }}
          />

          <input
            type="text"
            value={value.startsWith('data:') ? '(Local preview image)' : value}
            readOnly={value.startsWith('data:')}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholderUrl}
            className="w-full rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs text-[#D4D4D4] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      {message && (
        <p
          className={`text-xs ${
            message.type === 'error' ? 'text-red-400' : 'text-[#A3A3A3]'
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
