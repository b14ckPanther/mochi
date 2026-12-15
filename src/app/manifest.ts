import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/learn',
    name: 'Mochi: coding assessment practice',
    short_name: 'Mochi',
    description: 'A 3D teacher that sits on your code. Lessons, real grading and live guided sessions for coding online assessments.',
    start_url: '/learn',
    scope: '/',
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone'],
    orientation: 'any',
    background_color: '#0b0b0c',
    theme_color: '#0b0b0c',
    categories: ['education', 'developer', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Continue where I left off', short_name: 'Continue', url: '/learn?go=next', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Review pattern cards', short_name: 'Cards', url: '/learn?go=cards', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Start a mock assessment', short_name: 'Mock', url: '/learn?go=mock', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'My progress', short_name: 'Progress', url: '/learn?go=progress', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
