'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { play } from '@/lib/sfx';

type Ask = { text: string; ok: string; cancel: string; resolve: (v: boolean) => void };
let current: Ask | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

/** In-app replacement for window.confirm. Resolves true when the learner accepts. */
export function confirmUI(text: string, ok = 'Yes', cancel = 'Cancel'): Promise<boolean> {
  current?.resolve(false);
  return new Promise((resolve) => { current = { text, ok, cancel, resolve }; play('open'); emit(); });
}
function close(v: boolean) { const c = current; current = null; emit(); c?.resolve(v); play(v ? 'click' : 'close'); }

export function ConfirmHost() {
  const ask = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current, () => null);
  const okBtn = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!ask) { setShown(false); return; }
    const t = requestAnimationFrame(() => { setShown(true); okBtn.current?.focus(); });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(false); };
    window.addEventListener('keydown', key);
    return () => { cancelAnimationFrame(t); window.removeEventListener('keydown', key); };
  }, [ask]);
  if (!ask) return null;
  return (
    <div className={`fixed inset-0 z-[200] flex items-center justify-center bg-black/55 backdrop-blur-[3px] transition-opacity duration-200 ${shown ? 'opacity-100' : 'opacity-0'}`} onPointerDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
      <div role="alertdialog" aria-modal="true" aria-label={ask.text}
        className={`w-[min(420px,90vw)] rounded-2xl border border-line bg-panel p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] transition-transform duration-200 ${shown ? 'translate-y-0 scale-100' : 'translate-y-2 scale-[0.98]'}`}>
        <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">Mochi asks</div>
        <p className="text-[15.5px] leading-relaxed text-text">{ask.text}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={() => close(false)} className="rounded-xl px-4 py-2 text-[14px] text-mute transition hover:text-text cursor-pointer">{ask.cancel}</button>
          <button ref={okBtn} onClick={() => close(true)} className="rounded-xl bg-accent px-4 py-2 text-[14px] font-medium text-ink transition hover:brightness-110 cursor-pointer">{ask.ok}</button>
        </div>
      </div>
    </div>
  );
}
