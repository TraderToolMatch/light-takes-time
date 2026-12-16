import type { MetadataRoute } from 'next';
import { absolute } from '../lib/site-url';
import distances from '../lib/distances.json';
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/time-dilation', ...distances.routes.map(r => '/light-travel-time/' + r.slug)].map(path => ({ url: absolute(path) }));
}
