'use client';
import { useEffect, useRef, useState } from 'react';
import { play } from '@/lib/sfx';
import { react } from '@/lib/teacher';

const SPROUT = 'M12 2.6v18.8M3.9 7.3l16.2 9.4M3.9 16.7l16.2-9.4';
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * The arrival from the landing page. It starts on the exact frame the landing page ends on
 * (ink, with the sprout glowing at the centre), carries the sprout to Mochi in the teacher
 * panel, and opens the app outward from there like a lamp being lit.
 */
export default function Entrance() {
  const [on, setOn] = useState(false);
  const veil = useRef<HTMLDivElement>(null);
  const glyph = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem('mochi-enter') !== '1') return;
    sessionStorage.removeItem('mochi-enter');
    setOn(true);
  }, []);

  useEffect(() => {
    if (!on) return;
    const v = veil.current, g = glyph.current; if (!v || !g) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const W = innerWidth, H = innerHeight;
    // where Mochi lives: the 3D scene at the top of the teacher panel
    let scene = document.querySelector('aside canvas')?.getBoundingClientRect();
    // on phones the panel waits closed below the screen, so the sprout lands on the Mochi button instead
    if (!scene || scene.top >= H) scene = document.querySelector('[data-mochi-fab]')?.getBoundingClientRect();
    const tx = scene && scene.width ? scene.left + scene.width / 2 : W - 210;
    const ty = scene && scene.height ? scene.top + scene.height * 0.3 : 120;
    const far = Math.hypot(Math.max(tx, W - tx), Math.max(ty, H - ty)) + 40;
    let raf = 0; const t0 = performance.now();
    const HOLD = reduced ? 0 : 260, FLY = reduced ? 0 : 620, OPEN = reduced ? 320 : 820;
    let landed = false;

    const frame = (now: number) => {
      const t = now - t0;
      // 1. the sprout travels from the centre to Mochi's head, shrinking as it goes
      const f = reduced ? 1 : ease(Math.min(1, Math.max(0, (t - HOLD) / FLY)));
      const x = W / 2 + (tx - W / 2) * f, y = H / 2 + (ty - H / 2) * f - Math.sin(f * Math.PI) * 90;
      const s = 1 - 0.62 * f;
      g.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${f * 120}deg)`;
      if (!landed && f >= 1) { landed = true; react('happy', 2600); play('open'); }
      // 2. the dark opens outward from Mochi
      const o = easeInOut(Math.min(1, Math.max(0, (t - HOLD - FLY * 0.72) / OPEN)));
      if (reduced) { v.style.opacity = String(1 - Math.min(1, t / OPEN)); }
      else {
        const r = o * far, edge = 70 + 160 * (1 - o);
        const m = `radial-gradient(circle at ${tx}px ${ty}px, transparent ${r}px, #000 ${r + edge}px)`;
        v.style.maskImage = m; v.style.webkitMaskImage = m;
        g.style.opacity = String(1 - Math.max(0, (o - 0.25) / 0.5));
      }
      if (t < HOLD + FLY * 0.72 + OPEN + 60) raf = requestAnimationFrame(frame);
      else setOn(false);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on]);

  if (!on) return null;
  return (
    <div ref={veil} aria-hidden className="mochi-entrance fixed inset-0 z-[300] bg-[#0b0b0c]" style={{ viewTransitionName: 'mochi-hero' }}>
      <div ref={glyph} className="mochi-entrance-glyph" style={{ transform: 'translate(50vw, 50vh) translate(-50%, -50%)' }}>
        <svg viewBox="0 0 24 24"><path d={SPROUT} /></svg>
      </div>
    </div>
  );
}
