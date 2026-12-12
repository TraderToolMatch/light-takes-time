import type { Metadata, Viewport } from 'next';
import './globals.css';
import AnalyticsChoice from '../components/AnalyticsChoice';
import { siteUrl } from '../lib/site-url';

export const metadata: Metadata = {
  metadataBase: siteUrl,
  applicationName: 'Light Takes Time',
  authors: [{ name: 'Evan Christidis', url: 'https://evanchristidis.com/' }],
  robots: { index: true, follow: true, 'max-image-preview': 'large' },
  icons: {
    icon: [
      { url: '/assets/light-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/assets/light-icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/assets/light-180.png', type: 'image/png', sizes: '180x180' }],
  },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#06070c' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Instrument+Serif:ital@1&display=swap" rel="stylesheet" />
  </head><body>{children}<AnalyticsChoice /></body></html>;
}
