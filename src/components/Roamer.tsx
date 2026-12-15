'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getBridge } from '@/lib/agent';
import { isAsleep, react, useLive } from '@/lib/teacher';
import { play } from '@/lib/sfx';

import { sparkFocus } from '@/lib/agent';
const Scene = dynamic(() => import('./teacher/TeacherScene'), { ssr: false });
// smaller on phones, where it sits right on the code
let SIZE = 210;
const narrow = () => window.innerWidth < 1024;

type Target = { x: number; y: number; why: string };

/** On phones Mochi goes home when dropped on the floating Mochi button. */
function overFab(e: PointerEvent) {
  const r = document.querySelector('[data-mochi-fab]')?.getBoundingClientRect(); if (!r || !r.width) return false;
  return e.clientX > r.left - 40 && e.clientX < r.right + 20 && e.clientY > r.top - 40 && e.clientY < r.bottom + 20;
}

/** Set by the panel when the learner pulls Mochi out with the mouse; Roamer picks the drag up from there. */
export const pendingGrab: { current: { x: number; y: number } | null } = { current: null };

/** Mochi flies around the workspace: follows typing, inspects the question, can be grabbed and dragged. */
export default function Roamer({ onPet, level, onHome }: { onPet: () => void; level: number; onHome: () => void }) {
  const homeRef = useRef(onHome); homeRef.current = onHome;
  const live = useLive();
  const box = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const target = useRef<Target>({ x: 0, y: 0, why: 'start' });
  const drag = useRef<{ dx: number; dy: number; moved: boolean; sx: number; sy: number } | null>(null);
  const parkedUntil = useRef(0);
  const nextWander = useRef(0);
  const [grabbed, setGrabbed] = useState(false);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  SIZE = narrow() ? 150 : 210;

  useEffect(() => {
    const W = () => window.innerWidth, H = () => window.innerHeight;
    // on phones Mochi steps out of its button in the corner
    pos.current = narrow() ? { x: W() - SIZE - 12, y: H() - SIZE - 90, vx: 0, vy: 0 } : { x: W() - 420 - SIZE - 40, y: H() * 0.5, vx: 0, vy: 0 };
    const g = pendingGrab.current; pendingGrab.current = null;
    if (g) {
      pos.current = { x: g.x - SIZE / 2, y: g.y - SIZE / 2, vx: 0, vy: 0 };
      drag.current = { dx: SIZE / 2, dy: SIZE / 2, moved: true, sx: g.x, sy: g.y };
      setGrabbed(true); react('nervous', 60000); play('poke');
    }
    let raf = 0, last = performance.now();
    const pick = (now: number) => {
      if (drag.current || now < parkedUntil.current || isAsleep()) return;
      const b = getBridge(); const ed = b?.editor();
      const edge = (document.querySelector('main .monaco-editor')?.getBoundingClientRect().right ?? W() - 520) - SIZE * 0.55;
      const ap = ed?.agentPoint(); if (ap) { target.current = { x: ap.x - SIZE * 0.35, y: Math.max(8, ap.y - SIZE - 4), why: 'agent' }; return; }
      const fp = sparkFocus.until > Date.now() ? ed?.linePoint(sparkFocus.line) : null;
      if (fp) { target.current = { x: fp.x - SIZE * 0.2, y: Math.max(8, fp.y - SIZE - 4), why: 'agent' }; return; }
      const typedAgo = ed ? Date.now() - ed.lastUserEditAt() : Infinity;
      const cp = ed?.caretPoint();
      if (cp && typedAgo < 6000) { target.current = { x: edge, y: cp.y - SIZE * 0.55, why: 'watch' }; return; }
      if (now > nextWander.current) {
        const main = document.querySelector('main')?.getBoundingClientRect();
        const left = main ? main.left + 30 : 300, right = main ? main.right - SIZE - 30 : W() - 600;
        const spots: Target[] = [];
        document.querySelectorAll('main h1, main h2, main .prose-t, main pre').forEach((el) => { const r = el.getBoundingClientRect(); if (r.top > 40 && r.bottom < H() - 40) spots.push({ x: Math.min(right, r.right + 10), y: r.top - SIZE * 0.6, why: 'inspect' }); });
        spots.push({ x: left + Math.random() * (right - left), y: 80 + Math.random() * (H() - 260), why: 'wander' });
        target.current = spots[Math.floor(Math.random() * spots.length)];
        nextWander.current = now + 5000 + Math.random() * 7000;
      }
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pick(now);
      const p = pos.current;
      if (!drag.current) {
        // on phones, stay clear of the header and the tab bar
        const top = narrow() ? 60 : 8, bottom = narrow() ? 84 : 8;
        const tx = Math.max(8, Math.min(W() - SIZE - 8, target.current.x)), ty = Math.max(top, Math.min(H() - SIZE - bottom, target.current.y));
        const k = target.current.why === 'agent' ? 60 : target.current.why === 'watch' ? 30 : 9, damp = target.current.why === 'agent' ? 14 : 7;
        p.vx += ((tx - p.x) * k - p.vx * damp) * dt; p.vy += ((ty - p.y) * k - p.vy * damp) * dt;
        if (reduce) { p.x = tx; p.y = ty; p.vx = p.vy = 0; } else { p.x += p.vx * dt; p.y += p.vy * dt; }
      }
      const bob = reduce || drag.current ? 0 : Math.sin(now / 520) * 5;
      const tilt = Math.max(-18, Math.min(18, p.vx * 0.03));
      if (box.current) box.current.style.transform = `translate3d(${p.x}px, ${p.y + bob}px, 0) rotate(${tilt}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduce]);

  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { dx: e.clientX - pos.current.x, dy: e.clientY - pos.current.y, moved: false, sx: e.clientX, sy: e.clientY };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) { d.moved = true; setGrabbed(true); react('nervous', 60000); play('poke'); }
    if (d.moved) { const nx = e.clientX - d.dx, ny = e.clientY - d.dy; pos.current.vx = (nx - pos.current.x) * 30; pos.current.vy = (ny - pos.current.y) * 30; pos.current.x = nx; pos.current.y = ny; }
  };
  const up = (e: PointerEvent) => {
    const d = drag.current; drag.current = null; if (!d) return;
    if (d.moved && (narrow() ? overFab(e) : e.clientX > window.innerWidth - 420)) { setGrabbed(false); react('happy', 2000); play('pet'); homeRef.current(); return; }
    if (d.moved) { setGrabbed(false); parkedUntil.current = performance.now() + 25000; target.current = { x: pos.current.x, y: pos.current.y, why: 'parked' }; react('laugh', 2200); play('giggle'); }
  };

  const moveRef = useRef(move); moveRef.current = move; const upRef = useRef(up); upRef.current = up;
  useEffect(() => {
    const m = (e: PointerEvent) => moveRef.current(e), u = (e: PointerEvent) => upRef.current(e);
    window.addEventListener('pointermove', m); window.addEventListener('pointerup', u);
    return () => { window.removeEventListener('pointermove', m); window.removeEventListener('pointerup', u); };
  }, []);

  return createPortal(
    <div ref={box} onPointerDown={down} onDoubleClick={onHome}
      title="Drag me anywhere. Drop me on the right panel, or double-click, to send me home."
      className={`fixed left-0 top-0 z-30 select-none ${grabbed ? 'cursor-grabbing' : 'cursor-grab'}`} style={{ width: SIZE, height: SIZE, willChange: 'transform' }}>
      <div className="pointer-events-none absolute inset-x-4 bottom-0 h-4 rounded-full bg-black/40 blur-md" />
      <Scene mood={live.asleep ? 'sleep' : live.mood} onPet={onPet} level={level} className="h-full w-full" />
    </div>,
    document.body,
  );
}
