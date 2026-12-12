import type { Metadata, Viewport } from 'next';
import './globals.css';
import { siteUrl } from '../lib/site-url';

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: 'Light Takes Time | Interactive Speed of Light Simulator',
  description: 'Watch light travel from the Sun to Earth and across the solar system. Explore distances and light travel times in a free, cinematic educational experience.',
  alternates: { canonical: '/' },
  icons: { icon: '/assets/evan-mark.png', apple: '/assets/evan-mark.png' },
  openGraph: { type: 'website', siteName: 'Light Takes Time', url: '/', images: [{ url: '/assets/og.png', width: 1200, height: 630, alt: 'Light Takes Time' }] },
  twitter: { card: 'summary_large_image', images: ['/assets/og.png'] },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#06070c' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Instrument+Serif:ital@1&display=swap" rel="stylesheet" />
  </head><body>{children}</body></html>;
}
