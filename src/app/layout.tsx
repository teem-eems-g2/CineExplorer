import React from 'react';
import type { Metadata, Viewport } from 'next';
import { DM_Sans, Manrope, Instrument_Serif } from 'next/font/google';
import '../styles/tailwind.css';
import { WatchlistProvider } from '@/context/WatchlistContext';
import WatchlistDrawer from '@/components/WatchlistDrawer';
import TrailerModal from '@/components/TrailerModal';
import TmdbKeyModal from '@/components/TmdbKeyModal';
import CinemaRouletteMount from '@/components/CinemaRouletteMount';
import Toast from '@/components/Toast';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-editorial',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#08090D',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'CineExplorer — Curated Cinema, Trailers & Discovery',
  description:
    'CineExplorer helps film enthusiasts search, filter, and explore thousands of films with rich posters, ratings, cast details, and official trailers.',
  icons: {
    icon: [{ url: '/favicon.ico', type: 'image/x-icon' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${manrope.variable} ${instrumentSerif.variable}`}
    >
      <body className="bg-cine-bg text-cine-foreground antialiased selection:bg-cine-primary/25 selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-cine-primary focus:text-cine-bg focus:font-display focus:font-bold focus:text-sm"
        >
          Skip to main content
        </a>
        <WatchlistProvider>
          {children}
          <WatchlistDrawer />
          <TrailerModal />
          <TmdbKeyModal />
          <CinemaRouletteMount />
          <Toast />
        </WatchlistProvider>
      </body>
    </html>
  );
}
