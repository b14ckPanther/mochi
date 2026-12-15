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
    <div className={`fixed inset-0 z-[200] flex items-center justify-center bg-black/65 max-lg:items-end max-lg:px-3 max-lg:pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-[4px] transition-opacity duration-200 ${shown ? 'opacity-100' : 'opacity-0'}`} onPointerDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
      <div role="alertdialog" aria-modal="true" aria-label={ask.text}
        className={`sheet-lit w-[min(440px,90vw)] !bg-[#141211] p-7 max-lg:w-full max-lg:max-w-[520px] max-lg:p-6 max-lg:!rounded-[26px] shadow-[0_40px_100px_-20px_rgba(0,0,0,0.9)] transition duration-300 ease-glow ${shown ? 'translate-y-0 scale-100' : 'translate-y-3 scale-[0.97]'}`}>
        <div className="mb-3 flex items-center gap-2 text-[13px] text-hot"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" className="sprout" strokeWidth={3.2}><path d="M12 2.6v18.8M3.9 7.3l16.2 9.4M3.9 16.7l16.2-9.4" /></svg>Mochi asks</div>
        <p className="font-display text-[22px] font-bold leading-[1.2] tracking-[-0.015em] text-text">{ask.text}</p>
        <div className="mt-8 flex flex-wrap justify-end gap-2 max-lg:mt-7 max-lg:grid max-lg:grid-cols-2">
          <button onClick={() => close(false)} className="btn btn-ghost btn-sm">{ask.cancel}</button>
          <button ref={okBtn} onClick={() => close(true)} className="btn btn-primary btn-sm">{ask.ok}</button>
        </div>
      </div>
    </div>
  );
}
