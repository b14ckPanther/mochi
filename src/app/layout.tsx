import type { Metadata, Viewport } from 'next';
import './globals.css';

export const SITE = 'https://mochi.darb.co.il';
const DESCRIPTION = 'Free practice for coding online assessments. Ten lessons on the patterns they test, real grading with hidden tests, and a 3D teacher that codes next to you.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Mochi · Coding assessment practice with a 3D teacher', template: '%s · Mochi' },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Mochi', url: '/', title: 'Mochi', description: 'A small teacher that sits on your code. Free practice for coding online assessments.', locale: 'en_US' },
  twitter: { card: 'summary_large_image', title: 'Mochi', description: 'A small teacher that sits on your code. Free practice for coding online assessments.' },
  authors: [{ name: 'Nour Alden Mousa', url: 'https://zangeel.dev' }],
  creator: 'Nour Alden Mousa',
  applicationName: 'Mochi',
  appleWebApp: { capable: true, title: 'Mochi', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: '#0b0b0c', colorScheme: 'dark', viewportFit: 'cover', interactiveWidget: 'resizes-content' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
