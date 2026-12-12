import type { Metadata } from 'next';
import { absolute } from './site-url';

export const siteName = 'Light Takes Time';
export const creator = { '@type': 'Person', name: 'Evan Christidis', url: 'https://evanchristidis.com/' };
export const image = absolute('/assets/light-takes-time.jpg');
const imageAlt = 'Light Takes Time — Speed of Light Simulator. The Sun rises over the curve of Earth.';
export const homeTitle = 'Speed of Light Simulator | Light Takes Time';
export const homeDescription = 'Watch sunlight reach Earth in 8 minutes and 19 seconds. Compare light travel times to the Moon, Mars and Jupiter in a free, interactive 3D simulator.';

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const url = absolute(path);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'website', siteName, title, description, url,
      images: [{ url: image, width: 1200, height: 630, type: 'image/jpeg', alt: imageAlt }] },
    twitter: { card: 'summary_large_image', title, description, images: [{ url: image, alt: imageAlt }] },
  };
}

export const website = {
  '@type': 'WebSite', '@id': absolute('/#website'), url: absolute('/'),
  name: siteName, creator, inLanguage: 'en',
};
export const simulator = {
  '@type': ['WebApplication','LearningResource'], '@id': absolute('/#simulator'),
  name: siteName, url: absolute('/'), description: homeDescription, image, logo: absolute('/assets/light-512.png'), creator,
  isPartOf: { '@id': website['@id'] }, inLanguage: 'en', isAccessibleForFree: true,
  applicationCategory: 'EducationalApplication', operatingSystem: 'Any',
  learningResourceType: 'Interactive simulation',
  teaches: 'Calculate light travel time from distance and the speed of light in a vacuum.',
  offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
};
