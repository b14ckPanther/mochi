'use client';
import { useCallback, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { CARDS, PROMPTS, type PatternCard, type ReviewState } from '@/lib/cards';

/* ---------- helpers ---------- */

function subscribeMotion(cb: () => void) {
  const m = window.matchMedia('(prefers-reduced-motion: reduce)');
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  );
}

const lessonNo = (c: PatternCard) => CARDS.indexOf(c) + 1;
const isUnlocked = (c: PatternCard, unlocked: string[]) => unlocked.includes(c.lessonId) || unlocked.includes(c.id);

const preserve: CSSProperties = { transformStyle: 'preserve-3d' };
const hidden: CSSProperties = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };

function Mochi({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <rect x="2" y="4" width="20" height="17" rx="6" fill="#d97757" />
      <rect x="9" y="1" width="6" height="4" rx="2" fill="#d97757" />
      <circle cx="8.5" cy="12" r="2" fill="#1a0d08" />
      <circle cx="15.5" cy="12" r="2" fill="#1a0d08" />
      <circle cx="9" cy="11.4" r=".6" fill="#ecebe6" />
      <circle cx="16" cy="11.4" r=".6" fill="#ecebe6" />
      <path d="M9.5 16.5q2.5 1.8 5 0" stroke="#1a0d08" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Boxes({ box }: { box: number }) {
  return (
    <span className="flex items-center gap-1" title={box ? `Box ${box} of 5` : 'Not reviewed yet'}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-1.5 w-3 rounded-full ${i <= box ? 'bg-accent' : 'bg-line'}`} />
      ))}
    </span>
  );
}

/* ---------- card faces ---------- */

function Front({ c, box, sheen }: { c: PatternCard; box: number; sheen: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[22px] border border-accent/35 bg-gradient-to-b from-raise to-panel p-6" style={hidden}>
      <div className="pointer-events-none absolute inset-[7px] rounded-[16px] border border-line" />
      <div className="relative flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-mute">
        <span>Pattern {String(lessonNo(c)).padStart(2, '0')}</span>
        <Boxes box={box} />
      </div>
      <h3 className="font-display relative mt-6 text-[38px] font-extrabold leading-[0.98] tracking-tight text-text">{c.name}</h3>
      <p className="relative mt-3 text-[14.5px] leading-snug text-mute">{c.hook}</p>
      <div className="relative mt-auto rounded-2xl border border-line bg-ink/70 px-4 py-4">
        <pre className="font-mono text-[15px] leading-[1.35] text-accent">{c.glyph}</pre>
      </div>
      <div className="relative mt-4 text-[12px] text-faint">Tap to flip</div>
      {sheen && (
        <div
          className="pointer-events-none absolute inset-0 rounded-[22px] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: 'radial-gradient(420px circle at var(--mx,50%) var(--my,30%), rgba(255,236,220,.13), transparent 55%)', mixBlendMode: 'screen' }}
        />
      )}
    </div>
  );
}

function Back({ c, flipped = true }: { c: PatternCard; flipped?: boolean }) {
  return (
    <div
      className="absolute inset-0 flex flex-col gap-3 overflow-y-auto rounded-[22px] border border-accent/35 bg-gradient-to-b from-raise to-panel p-5"
      style={{ ...hidden, transform: 'rotateY(180deg)' }}
      aria-hidden={!flipped}
    >
      <div className="font-display text-[22px] font-extrabold text-text">{c.name}</div>
      <div>
        <div className="mb-1.5 text-[10.5px] uppercase tracking-[0.2em] text-mute">You will hear</div>
        <ul className="flex flex-wrap gap-1.5">
          {c.trigger.map((t) => (
            <li key={t} className="rounded-full border border-line bg-ink/60 px-2.5 py-1 text-[12px] text-text/90">{t}</li>
          ))}
        </ul>
      </div>
      <div>
        <div className="mb-1.5 text-[10.5px] uppercase tracking-[0.2em] text-mute">Skeleton</div>
        <pre className="overflow-x-auto rounded-xl border border-line bg-[#0e0e0f] px-3 py-2.5 font-mono text-[11.5px] leading-[1.45] text-text/90">{c.skeleton}</pre>
      </div>
      <div className="text-[12.5px] leading-snug"><span className="text-mute">Cost </span><span className="font-mono text-text">{c.complexity}</span></div>
      <div className="text-[12.5px] leading-snug"><span className="text-bad">Trap </span><span className="text-text/90">{c.trap}</span></div>
      <div className="mt-auto border-t border-line pt-3 font-display text-[16px] font-extrabold leading-snug text-accent">{c.mnemonic}</div>
    </div>
  );
}

/* ---------- a flippable, tilting card ---------- */

function FlipCard({ c, box, flipped, onFlip, height, reduced }: { c: PatternCard; box: number; flipped: boolean; onFlip: () => void; height: number; reduced: boolean }) {
  const tilt = useRef<HTMLDivElement>(null);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === 'touch' || !tilt.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const el = tilt.current;
    el.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - y) * 12).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  };
  const leave = () => {
    const el = tilt.current;
    if (!el) return;
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--rx', '0deg');
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onFlip(); }
  };

  return (
    <div
      className="group relative w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded-[22px]"
      style={{ perspective: 1100, height }}
      onPointerMove={move}
      onPointerLeave={leave}
      onClick={onFlip}
      onKeyDown={key}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={`${c.name}. ${flipped ? 'Showing the answer side' : 'Showing the front'}. Press to flip.`}
    >
      <div
        ref={tilt}
        className="absolute inset-0"
        style={{ ...preserve, transform: 'rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))', transition: reduced ? 'none' : 'transform .18s ease-out', willChange: reduced ? undefined : 'transform' }}
      >
        <div
          className="absolute inset-0 shadow-[0_18px_50px_-18px_rgba(0,0,0,.9)]"
          style={{ ...preserve, borderRadius: 22, transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)', transition: reduced ? 'none' : 'transform .7s cubic-bezier(.2,.8,.2,1)' }}
        >
          <Front c={c} box={box} sheen={!reduced} />
          <Back c={c} flipped={flipped} />
        </div>
      </div>
    </div>
  );
}

function LockedCard({ c, height }: { c: PatternCard; height: number }) {
  return (
    <div className="relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-line bg-panel/60 p-6 text-center" style={{ height }}>
      <div className="pointer-events-none absolute inset-[7px] rounded-[16px] border border-line/60" />
      <pre className="font-mono text-[15px] leading-[1.35] text-faint/50 blur-[1.5px] select-none" aria-hidden="true">{c.glyph}</pre>
      <div className="font-display mt-6 text-[28px] font-extrabold tracking-tight text-faint">???</div>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#55544f" strokeWidth="1.8" strokeLinecap="round" className="mt-3" aria-hidden="true">
        <rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
      <div className="mt-2 text-[13.5px] text-mute">Pass lesson {lessonNo(c)} to unlock</div>
    </div>
  );
}

/* ---------- collection ---------- */

function Collection({ unlocked, review, reduced }: { unlocked: string[]; review: ReviewState; reduced: boolean }) {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const got = CARDS.filter((c) => isUnlocked(c, unlocked)).length;
  return (
    <div>
      <div className="mb-6 flex items-center gap-3 text-[14px] text-mute">
        <span className="font-mono text-text">{got}</span> of {CARDS.length} collected
        <span className="h-1.5 w-40 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${(got / CARDS.length) * 100}%` }} /></span>
      </div>
      <div className="grid gap-7" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))' }}>
        {CARDS.map((c) =>
          isUnlocked(c, unlocked) ? (
            <FlipCard key={c.id} c={c} box={review[c.id]?.box ?? 0} flipped={!!flipped[c.id]} onFlip={() => setFlipped((f) => ({ ...f, [c.id]: !f[c.id] }))} height={560} reduced={reduced} />
          ) : (
            <LockedCard key={c.id} c={c} height={560} />
          ),
        )}
      </div>
    </div>
  );
}

/* ---------- review ---------- */

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
function promptFor(id: string): string {
  const c = CARDS.find((x) => x.id === id)!;
  const pool = [...(PROMPTS[id] ?? []), ...c.trigger.map((t) => `"...${t}..."`)];
  return pool[Math.floor(Math.random() * pool.length)];
}

type Session = { ids: string[]; prompts: string[]; i: number; knew: number };
function makeSession(ids: string[]): Session {
  const order = shuffle(ids);
  return { ids: order, prompts: order.map(promptFor), i: 0, knew: 0 };
}

function Review({ unlocked, review, onReview, reduced }: { unlocked: string[]; review: ReviewState; onReview: (id: string, knewIt: boolean) => void; reduced: boolean }) {
  const [now] = useState(() => Date.now());
  const have = CARDS.filter((c) => isUnlocked(c, unlocked));
  const due = have.filter((c) => !review[c.id] || review[c.id].due <= now);
  const [session, setSession] = useState<Session>(() => makeSession(due.map((c) => c.id)));
  const [revealed, setRevealed] = useState(false);

  const finish = useCallback((knew: boolean) => {
    const id = session.ids[session.i];
    onReview(id, knew);
    setRevealed(false);
    setSession((s) => ({ ...s, i: s.i + 1, knew: s.knew + (knew ? 1 : 0) }));
  }, [session, onReview]);

  if (have.length === 0) {
    return (
      <Notice line="Nothing to review yet. Pass a lesson and I will hand you your first card.">
        <span className="text-[13px] text-faint">Cards appear here as you pass lessons.</span>
      </Notice>
    );
  }

  const total = session.ids.length;
  if (session.i >= total) {
    const line = total === 0
      ? 'Nothing is due. Your brain is on a well-earned coffee break.'
      : session.knew === total
        ? 'Clean sweep. I would clap, but I am a desk toy and have no hands.'
        : 'Done. The ones you missed come back soon. That is the point, not a punishment.';
    return (
      <Notice line={line}>
        <div className="flex flex-col items-center gap-3">
          {total > 0 && <div className="font-mono text-[14px] text-mute">{session.knew} of {total} knew it</div>}
          <button onClick={() => { setSession(makeSession(have.map((c) => c.id))); setRevealed(false); }} className="cursor-pointer rounded-full border border-line px-5 py-2 text-[14px] text-text transition hover:border-accent/60">Practise all {have.length} anyway</button>
        </div>
      </Notice>
    );
  }

  const c = CARDS.find((x) => x.id === session.ids[session.i])!;
  return (
    <div className="mx-auto max-w-[420px]">
      <div className="mb-4 flex items-center gap-3 text-[13px] text-mute">
        <span className="font-mono text-text">{session.i + 1}</span> / {total}
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(session.i / total) * 100}%` }} /></span>
      </div>

      {!revealed ? (
        <div className="relative flex flex-col rounded-[22px] border border-accent/35 bg-gradient-to-b from-raise to-panel p-7" style={{ minHeight: 420 }}>
          <div className="pointer-events-none absolute inset-[7px] rounded-[16px] border border-line" />
          <div className="relative text-[11px] uppercase tracking-[0.2em] text-mute">Which pattern?</div>
          <p className="font-display relative mt-5 text-[28px] font-extrabold leading-[1.1] tracking-tight text-text">{session.prompts[session.i]}</p>
          <p className="relative mt-4 text-[14px] text-mute">Picture the skeleton before you flip.</p>
          <button onClick={() => setRevealed(true)} className="relative mt-auto cursor-pointer rounded-full bg-accent px-6 py-3 text-[15px] font-medium text-[#1a0d08] transition hover:brightness-110">Reveal the card</button>
        </div>
      ) : (
        <div>
          <FlipCard key={c.id} c={c} box={review[c.id]?.box ?? 0} flipped onFlip={() => {}} height={600} reduced={reduced} />
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button onClick={() => finish(false)} className="cursor-pointer rounded-full border border-line px-5 py-3 text-[15px] text-text transition hover:border-bad/70">Not yet</button>
            <button onClick={() => finish(true)} className="cursor-pointer rounded-full bg-accent px-5 py-3 text-[15px] font-medium text-[#1a0d08] transition hover:brightness-110">Knew it</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Notice({ line, children }: { line: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[460px] flex-col items-center rounded-[22px] border border-line bg-panel px-8 py-12 text-center">
      <Mochi size={44} />
      <p className="font-display mt-5 text-[24px] font-extrabold leading-tight tracking-tight text-text">{line}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

/* ---------- view ---------- */

export default function Cards({ unlocked, review, onReview }: { unlocked: string[]; review: ReviewState; onReview: (id: string, knewIt: boolean) => void }) {
  const [mode, setMode] = useState<'collection' | 'review'>('collection');
  const reduced = useReducedMotion();
  return (
    <div className="pb-32">
      <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-mute">Memorize it</div>
      <h1 className="font-display mb-3 text-[44px] font-extrabold leading-none tracking-tight text-text">Pattern cards</h1>
      <p className="mb-8 max-w-[600px] text-[16px] leading-relaxed text-text/80">Ten patterns cover most of what you will meet. Pass a lesson to collect its card, then flip them until the skeletons come out of your fingers on their own.</p>
      <div role="tablist" className="mb-9 inline-flex rounded-full border border-line bg-panel p-1">
        {(['collection', 'review'] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={`cursor-pointer rounded-full px-5 py-2 text-[14px] transition ${mode === m ? 'bg-accent text-[#1a0d08]' : 'text-mute hover:text-text'}`}>
            {m === 'collection' ? 'Collection' : 'Review'}
          </button>
        ))}
      </div>
      {mode === 'collection' ? <Collection unlocked={unlocked} review={review} reduced={reduced} /> : <Review unlocked={unlocked} review={review} onReview={onReview} reduced={reduced} />}
    </div>
  );
}
