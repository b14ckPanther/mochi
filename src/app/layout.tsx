import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Mochi', template: '%s · Mochi' },
  description: 'Practice for coding online assessments, with a 3D teacher that codes next to you.',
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
