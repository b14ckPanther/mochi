'use client';
import { useRef, useSyncExternalStore } from 'react';

/** Below the desktop breakpoint the app turns into a phone app: tab bar, slim header, Mochi in a sheet. */
const PHONE = '(max-width: 1023px)';
export const useIsPhone = () => useSyncExternalStore(
  (f) => { const m = matchMedia(PHONE); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
  () => matchMedia(PHONE).matches,
  () => false,
);

/* ---------- is Mochi's sheet open (phones only) ---------- */
let teacherOpen = false;
const subs = new Set<() => void>();
export const useTeacherOpen = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => teacherOpen, () => false);
export function setTeacherOpen(v: boolean) { if (teacherOpen === v) return; teacherOpen = v; subs.forEach((f) => f()); }

/* ---------- one scroll lock, shared by every sheet ---------- */
const locks = new Set<string>();
export function lockScroll(who: string, on: boolean) {
  if (on) locks.add(who); else locks.delete(who);
  document.documentElement.classList.toggle('sheet-open', locks.size > 0);
}

export const reducedMotion = () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Drag a sheet down by its handle to close it. The sheet follows the finger, then either
 * springs back or leaves, depending on how far and how fast it went.
 */
export function useSwipeDown(sheet: React.RefObject<HTMLElement | null>, onClose: () => void) {
  const d = useRef<{ y: number; dy: number; v: number; t: number; id: number } | null>(null);
  const end = (e: React.PointerEvent) => {
    const s = d.current; d.current = null; const el = sheet.current; if (!s || !el || s.id !== e.pointerId) return;
    el.style.removeProperty('transition');
    if (s.dy > 110 || (s.dy > 24 && s.v > 0.5)) {
      // leave from where the finger let go, then forget the offset once it is out of sight
      onClose(); setTimeout(() => el.style.removeProperty('translate'), 700);
    } else el.style.removeProperty('translate');
  };
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest('button, select, a, textarea, input')) return;
      d.current = { y: e.clientY, dy: 0, v: 0, t: performance.now(), id: e.pointerId };
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = d.current, el = sheet.current; if (!s || !el || s.id !== e.pointerId) return;
      const dy = Math.max(0, e.clientY - s.y), now = performance.now();
      s.v = (dy - s.dy) / Math.max(1, now - s.t); s.dy = dy; s.t = now;
      el.style.transition = 'none';
      el.style.translate = `0 ${s.dy}px`;
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}
