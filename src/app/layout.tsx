import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'Mochi · OA tutor', description: 'Practice for coding online assessments, with a 3D teacher that codes next to you.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
