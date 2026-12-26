import { getPortfolio, isBlobConnected } from '@/lib/blob-storage';
import { AdminClientShell } from './AdminClientShell';

export default async function AdminRoute() {
  const data = await getPortfolio();
  return <AdminClientShell initialData={data} blobConnected={isBlobConnected()} />;
}
