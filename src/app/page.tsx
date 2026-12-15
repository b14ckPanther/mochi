import { preload } from 'react-dom';
import Landing from '@/components/landing/Landing';

export default function Home() {
  // the first thing painted is Mochi's name, set in Cabinet Grotesk Extrabold
  preload('/fonts/CabinetGrotesk-Extrabold.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return <Landing />;
}
