import { preload } from 'react-dom';
import Landing from '@/components/landing/Landing';
import { SITE } from './layout';

/** What the page is, for search engines: a free education app, and who made it. */
const LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Mochi',
  url: SITE,
  description: 'Free practice for coding online assessments, with a 3D teacher that codes next to you.',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  author: { '@type': 'Person', name: 'Nour Alden Mousa', url: 'https://zangeel.dev' },
  isAccessibleForFree: true,
  inLanguage: 'en',
};

export default function Home() {
  // the first thing painted is Mochi's name, set in Cabinet Grotesk Extrabold
  preload('/fonts/CabinetGrotesk-Extrabold.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(LD) }} />
      <Landing />
    </>
  );
}
