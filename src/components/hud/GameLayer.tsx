'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { on } from '@/lib/events';

const ACCENT = 'var(--color-accent)';
const reduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Big =
  | { id: number; kind: 'allPass'; title: string; tests: number }
  | { id: number; kind: 'levelUp'; level: number };
type Xp = { id: number; amount: number; reason: string; x?: number; y?: number };
type Ach = { id: number; title: string; detail: string };
type Tst = { id: number; text: string };

/* Splits text into words of chars so wrapping works and letters can be staggered. */
function Letters({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((w, wi, arr) => (
        <span key={wi} className="inline-block whitespace-nowrap">
          {w.split('').map((c, ci) => (
            <span key={ci} data-ch className="inline-block will-change-transform">
              {c}
            </span>
          ))}
          {wi < arr.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  );
}

/* ---------- signature: all tests pass ---------- */
function AllPass({ title, tests, onDone }: { title: string; tests: number; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    const count = q('[data-count]')[0] as HTMLElement;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => done.current() });
      if (reduced()) {
        count.textContent = `${tests} / ${tests}`;
        tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25 }).to(el, { opacity: 0, duration: 0.3 }, '+=1.1');
        return;
      }
      const proxy = { n: 0 };
      tl.fromTo('[data-bg]', { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' }, 0)
        .fromTo('[data-burst]', { scale: 0.15, opacity: 0.9 }, { scale: 1.7, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0.05)
        .fromTo('[data-stage]', { scale: 0.96 }, { scale: 1.03, duration: 1.7, ease: 'none' }, 0)
        .fromTo(
          '[data-ch]',
          { yPercent: 120, opacity: 0, rotate: 5, scaleY: 1.4 },
          { yPercent: 0, opacity: 1, rotate: 0, scaleY: 1, duration: 0.5, ease: 'back.out(2.4)', stagger: 0.035 },
          0.1,
        )
        .fromTo('[data-line]', { scaleX: 0, transformOrigin: 'left center' }, { scaleX: 1, duration: 0.55, ease: 'expo.inOut' }, 0.3)
        .fromTo('[data-meta]', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out', stagger: 0.08 }, 0.55)
        .to(
          proxy,
          { n: tests, duration: 0.5, ease: 'power2.out', onUpdate: () => { count.textContent = `${Math.round(proxy.n)} / ${tests}`; } },
          0.55,
        )
        .to('[data-ch]', { yPercent: -60, opacity: 0, duration: 0.28, ease: 'power2.in', stagger: 0.012 }, 1.35)
        .to('[data-meta]', { opacity: 0, duration: 0.2 }, 1.35)
        .set('[data-line]', { transformOrigin: 'right center' }, 1.4)
        .to('[data-line]', { scaleX: 0, duration: 0.3, ease: 'expo.in' }, 1.4)
        .to('[data-bg]', { opacity: 0, duration: 0.3, ease: 'power1.out' }, 1.55);
    }, el);
    return () => ctx.revert();
  }, [tests]);

  return (
    <div ref={root} className="absolute inset-0 flex items-center justify-center overflow-hidden">
      <div
        data-bg
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, rgba(11,11,12,.82) 0%, rgba(11,11,12,.94) 100%)' }}
      />
      <div
        data-burst
        className="absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,164,94,.55) 0%, rgba(217,119,87,.14) 40%, transparent 70%)' }}
      />
      <div data-stage className="relative w-full max-w-[1400px] px-6 text-center">
        <div data-meta className="mb-5 text-[15px] text-soft">
          {title}
        </div>
        <h2
          className="font-display font-extrabold leading-[0.9] tracking-[-0.045em] text-[#fff4e8] [text-shadow:0_0_40px_rgb(255_140_70/0.55)]"
          style={{ fontSize: 'clamp(3rem, 12vw, 10rem)' }}
        >
          <Letters text="All tests pass" />
        </h2>
        <div data-line className="mx-auto mt-6 h-px w-full max-w-[900px]" style={{ background: ACCENT, boxShadow: '0 0 18px rgba(217,119,87,.8)' }} />
        <div data-meta data-count className="mt-5 font-mono text-2xl tracking-widest" style={{ color: ACCENT }}>
          0 / {tests}
        </div>
      </div>
    </div>
  );
}

/* ---------- signature: level up ---------- */
const SPARKS = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2 + ((i * 37) % 11) * 0.02;
  const d = 180 + ((i * 53) % 9) * 22;
  return { a, d, line: i % 3 === 0, s: 5 + ((i * 7) % 5) * 2 };
});

function LevelUp({ level, onDone }: { level: number; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => done.current() });
      if (reduced()) {
        tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25 }).to(el, { opacity: 0, duration: 0.3 }, '+=1.5');
        return;
      }
      tl.fromTo('[data-bg]', { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0)
        .fromTo('[data-ring]', { scale: 0.2, opacity: 1 }, { scale: 2.6, opacity: 0, duration: 1.1, ease: 'expo.out' }, 0.1)
        .fromTo('[data-ring2]', { scale: 0.2, opacity: 0.7 }, { scale: 1.8, opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.22)
        .fromTo(
          '[data-spark]',
          { x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 },
          {
            x: (i: number) => Math.cos(SPARKS[i].a) * SPARKS[i].d,
            y: (i: number) => Math.sin(SPARKS[i].a) * SPARKS[i].d,
            rotate: (i: number) => (i % 2 ? 140 : -140),
            opacity: 0,
            scale: 0.4,
            duration: 1.3,
            ease: 'expo.out',
            stagger: 0.008,
          },
          0.15,
        )
        .fromTo('[data-eyebrow]', { opacity: 0, y: 10, letterSpacing: '0.7em' }, { opacity: 1, y: 0, letterSpacing: '0.35em', duration: 0.6, ease: 'power3.out' }, 0.15)
        .fromTo(
          '[data-ch]',
          { scale: 0.2, opacity: 0, yPercent: 40 },
          { scale: 1, opacity: 1, yPercent: 0, duration: 0.6, ease: 'back.out(3)', stagger: 0.06 },
          0.2,
        )
        .fromTo('[data-line]', { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'expo.out' }, 0.45)
        .to('[data-stage]', { scale: 1.05, duration: 2, ease: 'none' }, 0.1)
        .to(['[data-ch]', '[data-eyebrow]'], { opacity: 0, y: -20, duration: 0.3, ease: 'power2.in', stagger: 0.02 }, 1.8)
        .to('[data-line]', { opacity: 0, duration: 0.25 }, 1.85)
        .to('[data-bg]', { opacity: 0, duration: 0.35 }, 1.9);
    }, el);
    return () => ctx.revert();
  }, [level]);

  return (
    <div ref={root} className="absolute inset-0 flex items-center justify-center overflow-hidden">
      <div
        data-bg
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, rgba(11,11,12,.7) 0%, rgba(11,11,12,.92) 100%)' }}
      />
      <div data-ring className="absolute left-1/2 top-1/2 h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full border" style={{ borderColor: ACCENT }} />
      <div data-ring2 className="absolute left-1/2 top-1/2 h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-line" />
      {SPARKS.map((s, i) => (
        <span
          key={i}
          data-spark
          className="absolute left-1/2 top-1/2"
          style={{
            width: s.line ? s.s * 3 : s.s,
            height: s.line ? 2 : s.s,
            marginLeft: -s.s / 2,
            marginTop: -s.s / 2,
            background: ACCENT,
            transform: `rotate(${(s.a * 180) / Math.PI}deg)`,
            opacity: 0,
          }}
        />
      ))}
      <div data-stage className="relative text-center">
        <div data-eyebrow className="mb-4 text-[15px] text-soft">
          Level up
        </div>
        <h2 className="font-display font-extrabold leading-[0.9] tracking-[-0.045em] text-[#fff4e8] [text-shadow:0_0_40px_rgb(255_140_70/0.55)]" style={{ fontSize: 'clamp(4rem, 15vw, 12rem)' }}>
          <Letters text={`Level ${level}`} />
        </h2>
        <div data-line className="mx-auto mt-5 h-px w-48" style={{ background: ACCENT, boxShadow: '0 0 14px rgba(217,119,87,.8)' }} />
      </div>
    </div>
  );
}

/* ---------- small things ---------- */
function XpFloater({ x: it, onDone }: { x: Xp; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      if (reduced()) {
        gsap.timeline({ onComplete: () => done.current() }).fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.15 }).to(el, { opacity: 0, duration: 0.3 }, '+=0.6');
        return;
      }
      gsap
        .timeline({ onComplete: () => done.current() })
        .fromTo(el, { y: 8, opacity: 0, scale: 0.8 }, { y: -6, opacity: 1, scale: 1, duration: 0.25, ease: 'back.out(3)' })
        .to(el, { y: -64, duration: 0.9, ease: 'power2.out' }, 0.1)
        .to(el, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 0.75);
    }, el);
    return () => ctx.revert();
  }, []);
  const pos: React.CSSProperties =
    it.x !== undefined && it.y !== undefined
      ? { left: it.x, top: it.y, transform: 'translateX(-50%)' }
      : { left: '50%', bottom: 96, transform: 'translateX(-50%)' };
  return (
    <div className="absolute" style={pos}>
      <div ref={ref} className="whitespace-nowrap font-mono text-sm font-medium opacity-0" style={{ color: ACCENT, textShadow: '0 0 12px rgba(217,119,87,.5)' }}>
        +{it.amount} xp
        {it.reason && <span className="ml-2 text-xs text-mute">{it.reason}</span>}
      </div>
    </div>
  );
}

function AchCard({ a, onDone }: { a: Ach; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => done.current() });
      if (reduced()) {
        tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25 }).to(el, { opacity: 0, duration: 0.3 }, '+=3');
        return;
      }
      tl.fromTo(el, { y: -40, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.8)' })
        .fromTo('[data-hair]', { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'expo.out' }, 0.15)
        .to(el, { y: -24, opacity: 0, duration: 0.35, ease: 'power2.in' }, 3.15);
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className="sheet-lit relative w-[min(92vw,380px)] overflow-hidden !bg-[#151211] px-5 py-4 opacity-0 shadow-[0_20px_60px_-20px_rgba(0,0,0,.8)]">
      <div data-hair className="absolute inset-x-0 top-0 h-px origin-left" style={{ background: ACCENT }} />
      <div className="mb-1 text-[12.5px] text-hot">
        Achievement
      </div>
      <div className="font-display text-xl font-extrabold leading-tight text-text">{a.title}</div>
      <div className="mt-1 text-sm text-mute">{a.detail}</div>
    </div>
  );
}

function Streak({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      if (reduced()) {
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 });
        return;
      }
      gsap.fromTo(el, { scale: 1.35, opacity: 0, y: 8 }, { scale: 1, opacity: 1, y: 0, duration: 0.5, ease: 'back.out(3)' });
      gsap.fromTo('[data-glow]', { opacity: 0.9, scale: 0.6 }, { opacity: 0, scale: 2.2, duration: 0.8, ease: 'expo.out' });
    }, el);
    return () => ctx.revert();
  }, [count]);
  return (
    <div ref={ref} className="sheet absolute bottom-6 right-6 max-lg:bottom-[calc(var(--dock)+92px)] max-lg:right-4 flex items-center gap-2 !rounded-full !bg-[#151211] px-4 py-2 opacity-0">
      <span data-glow className="absolute inset-0 rounded-full" style={{ boxShadow: `0 0 0 1px ${ACCENT}` }} />
      <span className="glow-dot" />
      <span className="font-display text-lg font-extrabold leading-none text-text">{count}</span>
      <span className="text-[13px] text-mute">in a row</span>
    </div>
  );
}

function ToastItem({ t, onDone }: { t: Tst; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => done.current() });
      if (reduced()) {
        tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 }).to(el, { opacity: 0, duration: 0.3 }, '+=1.8');
        return;
      }
      tl.fromTo(el, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }).to(el, { y: 8, opacity: 0, duration: 0.3, ease: 'power2.in' }, 2.2);
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className="rounded-lg border border-line bg-raise px-4 py-2 font-sans text-sm text-text opacity-0 shadow-[0_12px_40px_-12px_rgba(0,0,0,.8)]">
      {t.text}
    </div>
  );
}

/* ---------- layer ---------- */
export default function GameLayer() {
  const nid = useRef(0);
  const [queue, setQueue] = useState<Big[]>([]);
  const [xps, setXps] = useState<Xp[]>([]);
  const [achs, setAchs] = useState<Ach[]>([]);
  const [toasts, setToasts] = useState<Tst[]>([]);
  const [streak, setStreak] = useState<{ count: number; key: number } | null>(null);
  const streakTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const off = on((e) => {
      const id = ++nid.current;
      switch (e.type) {
        case 'xp':
          setXps((l) => [...l.slice(-5), { id, amount: e.amount, reason: e.reason, x: e.x, y: e.y }]);
          break;
        case 'allPass':
          setQueue((q) => (q.length > 5 ? q : [...q, { id, kind: 'allPass', title: e.title, tests: e.tests }]));
          break;
        case 'levelUp':
          setQueue((q) => (q.length > 5 ? q : [...q, { id, kind: 'levelUp', level: e.level }]));
          break;
        case 'streak':
          setStreak({ count: e.count, key: id });
          if (streakTimer.current) clearTimeout(streakTimer.current);
          streakTimer.current = setTimeout(() => setStreak(null), 3500);
          break;
        case 'achievement':
          setAchs((l) => [...l, { id, title: e.title, detail: e.detail }]);
          break;
        case 'toast':
          setToasts((l) => [...l.slice(-2), { id, text: e.text }]);
          break;
      }
    });
    return () => {
      off();
      if (streakTimer.current) clearTimeout(streakTimer.current);
    };
  }, []);

  const big = queue[0];
  const shiftBig = () => setQueue((q) => q.slice(1));

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 40 }}>
      {big?.kind === 'allPass' && <AllPass key={big.id} title={big.title} tests={big.tests} onDone={shiftBig} />}
      {big?.kind === 'levelUp' && <LevelUp key={big.id} level={big.level} onDone={shiftBig} />}

      {xps.map((x) => (
        <XpFloater key={x.id} x={x} onDone={() => setXps((l) => l.filter((i) => i.id !== x.id))} />
      ))}

      {streak && <Streak key="streak" count={streak.count} />}

      <div className="absolute inset-x-0 top-5 flex flex-col items-center gap-3 max-lg:top-[calc(var(--top-h)+12px)] max-lg:px-4">
        {achs.map((a) => (
          <AchCard key={a.id} a={a} onDone={() => setAchs((l) => l.filter((i) => i.id !== a.id))} />
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-2 max-lg:bottom-[calc(var(--dock)+92px)] max-lg:px-4">
        {toasts.map((t) => (
          <ToastItem key={t.id} t={t} onDone={() => setToasts((l) => l.filter((i) => i.id !== t.id))} />
        ))}
      </div>
    </div>
  );
}
