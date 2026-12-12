// Canonical URLs must stay consistent across deployment aliases.
export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://lighttakestime.com/');
export const absolute = (path: string) => new URL(path, siteUrl).href;
