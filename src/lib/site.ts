import { PROFILE } from '@/data/profile';

/** The address that search engines and shared links use. */
export const SITE_URL = 'https://chinmoydatta.vercel.app';
export const absolute = (path: string) => new URL(path, SITE_URL).href;

export const PERSON = {
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: PROFILE.name,
  alternateName: PROFILE.fullName,
  jobTitle: PROFILE.role,
  worksFor: { '@type': 'Organization', name: PROFILE.company, url: PROFILE.companyUrl },
  alumniOf: { '@type': 'CollegeOrUniversity', name: PROFILE.university },
  address: { '@type': 'PostalAddress', addressLocality: PROFILE.city, addressCountry: 'BD' },
  url: SITE_URL,
  image: absolute('/hero-image/chinmoy-hoodie.webp'),
};
