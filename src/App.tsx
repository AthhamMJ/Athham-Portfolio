import { useEffect, useState } from 'react';
import { AdminPage } from './components/AdminPage';
import { PortfolioView } from './components/PortfolioView';
import { DEFAULT_PORTFOLIO, sanitizeImageSrc } from './lib/defaultData';
import type { PortfolioData } from './lib/schema';

function usePathname(): [string, (nextPath: string) => void] {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );

  useEffect(() => {
    function onPopState() {
      setPathname(window.location.pathname);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigate(nextPath: string) {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  return [pathname, navigate];
}

export default function App() {
  const [pathname, navigate] = usePathname();
  const [data, setData] = useState<PortfolioData>(DEFAULT_PORTFOLIO);
  const [blobConnected, setBlobConnected] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPortfolio() {
      try {
        const res = await fetch('/api/portfolio', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as {
          data?: PortfolioData;
          blobConnected?: boolean;
        };
        if (!active) return;
        if (json.data) {
          setData(json.data);
        }
        setBlobConnected(Boolean(json.blobConnected));
      } catch {
        // Fallback silently to bundled seed data when offline or in static preview
      }
    }
    void loadPortfolio();
    return () => {
      active = false;
    };
  }, []);

  // Sync dynamic document title, description, accent CSS var, and favicon
  useEffect(() => {
    document.title = data.meta.siteTitle;
    document.documentElement.style.setProperty('--accent', data.theme.accentColor);

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', data.meta.siteDescription);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', data.meta.siteTitle);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', data.meta.siteDescription);

    const faviconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (faviconLink) {
      faviconLink.href = sanitizeImageSrc(
        data.meta.favicon,
        '/placeholders/favicon.svg',
      );
    }
  }, [data]);

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  if (isAdminRoute) {
    return (
      <AdminPage
        initialData={data}
        initialBlobConnected={blobConnected}
        onSaved={(nextData) => setData(nextData)}
        onBackToSite={() => navigate('/')}
      />
    );
  }

  return (
    <PortfolioView
      data={data}
      onOpenAdmin={() => navigate('/admin')}
    />
  );
}
