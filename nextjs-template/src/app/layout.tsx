import type { Metadata } from 'next';
import { Anton, Caveat, Inter } from 'next/font/google';
import type { CSSProperties, ReactNode } from 'react';
import { getPortfolio } from '@/lib/blob-storage';
import './globals.css';

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-anton',
  display: 'swap',
});

const caveat = Caveat({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-caveat',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPortfolio();
  return {
    title: data.meta.siteTitle,
    description: data.meta.siteDescription,
    icons: {
      icon: data.meta.favicon,
    },
    openGraph: {
      title: data.meta.siteTitle,
      description: data.meta.siteDescription,
      type: 'website',
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const data = await getPortfolio();
  const accentStyle = {
    '--accent': data.theme.accentColor,
  } as CSSProperties;

  return (
    <html
      lang="en"
      style={accentStyle}
      className={`${anton.variable} ${caveat.variable} ${inter.variable} scroll-smooth`}
    >
      <body className="bg-[#0A0A0A] text-[#F5F5F5] antialiased selection:bg-[var(--accent)] selection:text-white">
        {children}
      </body>
    </html>
  );
}
