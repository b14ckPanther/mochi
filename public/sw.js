/* Mochi service worker: the app shell and Python work offline; the AI teacher needs the network. */
const VERSION = 'mochi-v1';
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;
const PYODIDE = 'mochi-pyodide-v0.26.4'; // survives app updates, it is large and versioned by URL
const MONACO = 'mochi-monaco'; // the editor, also versioned by URL
const PRECACHE = ['/', '/learn', '/py-worker.js', '/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png',
  '/fonts/Ubuntu-Regular.woff2', '/fonts/Ubuntu-Medium.woff2', '/fonts/Ubuntu-Bold.woff2', '/fonts/UbuntuMono-Regular.woff2',
  '/fonts/CabinetGrotesk-Bold.woff2', '/fonts/CabinetGrotesk-Extrabold.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (!k.startsWith(VERSION) && k !== PYODIDE && k !== MONACO) await caches.delete(k);
    await self.clients.claim();
  })());
});

const cacheFirst = async (req, name) => {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') (await caches.open(name)).put(req, res.clone());
  return res;
};

const networkFirst = async (req) => {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(RUNTIME)).put(req, res.clone());
    return res;
  } catch {
    return (await caches.match(req)) || (await caches.match(new URL(req.url).pathname.startsWith('/learn') ? '/learn' : '/')) || Response.error();
  }
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.startsWith('/pyodide/')) { e.respondWith(cacheFirst(req, PYODIDE)); return; }
  if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.startsWith('/npm/monaco-editor@')) { e.respondWith(cacheFirst(req, MONACO)); return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // the teacher is always live
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req)); return; }
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/fonts/') || url.pathname.startsWith('/icons/')) { e.respondWith(cacheFirst(req, RUNTIME)); return; }
  e.respondWith(networkFirst(req));
});

self.addEventListener('message', (e) => { if (e.data === 'skip-waiting') self.skipWaiting(); });
