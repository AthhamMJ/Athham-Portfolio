import { PortfolioView } from '@root/src/components/PortfolioView';
import { getPortfolio } from '@/lib/blob-storage';

export default async function HomePage() {
  const data = await getPortfolio();
  return <PortfolioView data={data} />;
}
