// Vercel provides these hostnames automatically. Set NEXT_PUBLIC_SITE_URL when
// connecting a custom domain to keep canonical URLs and social cards consistent.
const configured = process.env.NEXT_PUBLIC_SITE_URL;
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
export const siteUrl = new URL(configured || (host ? `https://${host}` : 'http://localhost:3000'));
