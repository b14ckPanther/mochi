'use client';
/*
 * Mochi's first drawn frame. Heavy work that isn't needed yet (Python's 5 MB engine) waits for it,
 * so on a phone the 3D teacher doesn't share the connection and the CPU with it.
 */
let drawn = false;
const waiting = new Set<() => void>();

export function markFirstFrame() {
  if (drawn) return;
  drawn = true;
  performance.mark?.('mochi-first-frame');
  waiting.forEach((f) => f());
  waiting.clear();
}

/** runs f once Mochi has drawn (or after `fallbackMs`, for pages without Mochi), when the browser is idle */
export function afterFirstFrame(f: () => void, fallbackMs = 4000) {
  let done = false;
  const idle = (cb: () => void) => ('requestIdleCallback' in window ? window.requestIdleCallback(cb, { timeout: 1500 }) : setTimeout(cb, 200));
  const go = () => { if (done) return; done = true; idle(f); };
  if (drawn) { go(); return; }
  waiting.add(go);
  setTimeout(go, fallbackMs);
}
