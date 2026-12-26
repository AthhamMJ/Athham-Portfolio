'use client';

import { useRouter } from 'next/navigation';
import { AdminPage } from '@/components/AdminPage';
import type { PortfolioData } from '@/lib/schema';

export function AdminClientShell({
  initialData,
  blobConnected,
}: {
  initialData: PortfolioData;
  blobConnected: boolean;
}) {
  const router = useRouter();
  return (
    <AdminPage
      initialData={initialData}
      initialBlobConnected={blobConnected}
      onSaved={() => router.refresh()}
      onBackToSite={() => router.push('/')}
    />
  );
}
