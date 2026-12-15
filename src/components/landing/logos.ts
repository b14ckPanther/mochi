/** Company marks for the landing page rail. Files live in /public/logos. Sources: see LOGO-SOURCES.md. */
export interface Logo {
  /** file name in /public/logos without the extension; absent when no official vector file was found */
  slug?: string;
  /** the accessible name, exactly as the company writes it */
  name: string;
  /** viewBox width and height of the file, for sizing by aspect ratio */
  w?: number;
  h?: number;
}

export const LOGOS: Logo[] = [
  { slug: 'wix', name: 'Wix', w: 24, h: 9.3 },
  { slug: 'monday', name: 'monday.com', w: 467.01, h: 85.01 },
  { slug: 'check-point', name: 'Check Point', w: 205, h: 44 },
  { slug: 'cyberark', name: 'CyberArk', w: 627.4, h: 125.5 },
  { slug: 'wiz', name: 'Wiz', w: 434.82, h: 194.12 },
  { slug: 'fiverr', name: 'Fiverr', w: 24, h: 7.18 },
  { slug: 'mobileye', name: 'Mobileye', w: 160.01, h: 24.27 },
  { slug: 'nice', name: 'NICE', w: 77, h: 28 },
  { slug: 'amdocs', name: 'Amdocs', w: 720, h: 156.614 },
  { slug: 'payoneer', name: 'Payoneer', w: 24, h: 24 },
  { slug: 'playtika', name: 'Playtika', w: 162.17, h: 37.28 },
  { slug: 'taboola', name: 'Taboola', w: 120, h: 28.3969 },
  { slug: 'outbrain', name: 'Outbrain', w: 120.57, h: 22.67 },
  { slug: 'jfrog', name: 'JFrog', w: 24, h: 24 },
  { slug: 'lightricks', name: 'Lightricks', w: 372, h: 78 },
  { slug: 'solaredge', name: 'SolarEdge', w: 173.454, h: 36.7975 },
  { name: 'Elbit Systems' },
  { slug: 'riskified', name: 'Riskified', w: 139, h: 22 },
  { slug: 'similarweb', name: 'Similarweb', w: 24, h: 24 },
  { slug: 'waze', name: 'Waze', w: 24, h: 24 },
  { slug: 'amazon', name: 'Amazon', w: 99, h: 33 },
  { slug: 'google', name: 'Google', w: 24, h: 24 },
  { slug: 'microsoft', name: 'Microsoft', w: 337.6, h: 72 },
  { slug: 'apple', name: 'Apple', w: 24, h: 24 },
  { slug: 'nvidia', name: 'NVIDIA', w: 24, h: 15.88 },
  { slug: 'intel', name: 'Intel', w: 24, h: 9.32 },
  { slug: 'meta', name: 'Meta', w: 24, h: 15.96 },
  { slug: 'motorola-solutions', name: 'Motorola Solutions', w: 24, h: 24 },
  { slug: 'cisco', name: 'Cisco', w: 24, h: 12.66 },
];
