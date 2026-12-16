'use client';
import { useInApp } from '@/lib/appmode';
import { AccountChip } from './Account';
import { useEffect, useRef, useState } from 'react';
import { DRILLS, LC, LESSONS } from '@/lib/content';
import { course } from '@/lib/course';
import { play } from '@/lib/sfx';
import { item, passed, useAppState, xpOf } from '@/lib/store';
import { go } from './Rail';
import { dueCards, installApp, useCanInstall } from './Pwa';
import { SoundToggle } from './SoundToggle';
import { Sprout } from './ui';
import { lockScroll, setTeacherOpen, useSwipeDown } from './phone';

type Sheet = 'learn' | 'practice' | null;
type Tab = 'start' | 'learn' | 'practice' | 'cards' | 'progress';
const PRACTICE = ['mock', 'free', 'lc', 'kit', 'sheet'];

const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const ICONS: Record<Tab, React.ReactNode> = {
  start: <Icon d={<><path d="M4 10.6 12 4l8 6.6V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19z" /><path d="M9.6 20.4v-5.6h4.8v5.6" /></>} />,
  learn: <Icon d={<><path d="M12 6.4C10.2 5 7.6 4.6 4 4.8v13.4c3.6-.2 6.2.2 8 1.6 1.8-1.4 4.4-1.8 8-1.6V4.8c-3.6-.2-6.2.2-8 1.6z" /><path d="M12 6.4v13.4" /></>} />,
  practice: <Icon d={<><path d="m8.4 7.6-4.6 4.4 4.6 4.4" /><path d="m15.6 7.6 4.6 4.4-4.6 4.4" /><path d="m13.4 5.4-2.8 13.2" /></>} />,
  cards: <Icon d={<><rect x="3.6" y="6.6" width="12.8" height="13.6" rx="2.4" /><path d="M7.6 3.8h10.2a2.4 2.4 0 0 1 2.4 2.4v10.6" /></>} />,
  progress: <Icon d={<><path d="M4.6 19.4h14.8" /><path d="M7.4 16v-3.4" /><path d="M12 16V8.6" /><path d="M16.6 16V5" /></>} />,
};

const Mini = ({ d }: { d: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const ROWS = {
  mock: <Mini d={<><circle cx="12" cy="13.4" r="7.2" /><path d="M12 9.6v3.8l2.4 1.6M9.8 3.4h4.4" /></>} />,
  free: <Mini d={<><path d="M4.6 19.4 5.4 15 15.6 4.8a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L9 18.6z" /><path d="m13.8 6.6 3.6 3.6" /></>} />,
  lc: <Mini d={<><path d="M9.4 6.4h10M9.4 12h10M9.4 17.6h10" /><path d="m4.4 6.4.9.9 1.7-1.8M4.4 12h2.4M4.4 17.6h2.4" /></>} />,
  kit: <Mini d={<><path d="M5 5.4h14a1.6 1.6 0 0 1 1.6 1.6v8.2a1.6 1.6 0 0 1-1.6 1.6h-7.4L7.4 20v-3.2H5a1.6 1.6 0 0 1-1.6-1.6V7A1.6 1.6 0 0 1 5 5.4z" /><path d="M8 10.2h8M8 13.4h5" /></>} />,
  sheet: <Mini d={<><path d="M6.6 3.6h7.6l4.2 4.2v11a1.6 1.6 0 0 1-1.6 1.6H6.6A1.6 1.6 0 0 1 5 18.8V5.2a1.6 1.6 0 0 1 1.6-1.6z" /><path d="M14 3.8V8h4.2M8.4 12.4h7.2M8.4 15.8h5" /></>} />,
};

/** The phone app's chrome: a slim header, a tab bar, and the Learn and Practice sheets. Hidden on desktop. */
export default function MobileNav() {
  const s = useAppState();
  const v = s.view;
  const canInstall = useCanInstall();
  const [sheet, setSheet] = useState<Sheet>(null);
  const { level } = xpOf(s, LESSONS.map((l: { id: string }) => l.id), DRILLS.map((d: { id: string }) => d.id));
  const c = course(s);
  const due = dueCards(s);
  const drillsDone = DRILLS.filter((d: { id: string }) => passed(item(s, 'd_' + d.id))).length;
  const lcDone = LC.filter(([, slug]: [string, string]) => s.lc[slug]?.s === 'Solved').length;

  const active: Tab = v === 'start' ? 'start' : v === 'cards' ? 'cards' : v === 'progress' ? 'progress'
    : PRACTICE.includes(v) ? 'practice' : 'learn';
  const lit = sheet ?? active;

  useEffect(() => { setSheet(null); }, [v]);
  useEffect(() => { lockScroll('nav', !!sheet); return () => lockScroll('nav', false); }, [sheet]);
  useEffect(() => {
    if (!sheet) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(null); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [sheet]);

  const tap = (t: Tab) => {
    setTeacherOpen(false);
    if (t === 'learn' || t === 'practice') { play(sheet === t ? 'close' : 'open'); setSheet(sheet === t ? null : t); return; }
    setSheet(null);
    if (t !== v) go(t);
  };
  const to = (id: string) => { setSheet(null); go(id); };

  const ring = 2 * Math.PI * 7.5;
  return (
    <>
      <header className="m-top lg:hidden">
        <button onClick={() => go('start')} onDoubleClick={() => { window.location.href = '/'; }} className="m-hit flex items-center gap-2 pl-1 pr-2 cursor-pointer" aria-label="Mochi, home">
          <Sprout size={18} />
          <span className="font-display text-[21px] font-extrabold leading-none tracking-[-0.02em]">Mochi</span>
        </button>
        <div className="flex items-center gap-1">
          <button onClick={() => go('progress')} aria-label={`${c.pct}% of the course, level ${level}. Open your progress`} className="m-course cursor-pointer">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="-rotate-90">
              <circle cx="9" cy="9" r="7.5" fill="none" stroke="rgb(242 233 221 / 0.12)" strokeWidth="2" />
              <circle cx="9" cy="9" r="7.5" fill="none" stroke="url(#m-ring)" strokeWidth="2" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * (1 - Math.max(0.02, c.pct / 100))} className="m-ring" />
              <defs><linearGradient id="m-ring" x1="0" x2="1"><stop offset="0" stopColor="#d97757" /><stop offset="1" stopColor="#ffa45e" /></linearGradient></defs>
            </svg>
            <span className="t-num text-text">{c.pct}%</span><span className="text-faint">·</span><span>level {level}</span>
          </button>
          <SoundToggle compact />
        </div>
      </header>

      <div className="m-scrim lg:hidden" data-open={!!sheet} onClick={() => { play('close'); setSheet(null); }} aria-hidden="true" />
      <NavSheet open={sheet === 'learn'} label="Learn" onClose={() => setSheet(null)}>
        <div className="m-sheet-title">Learn</div>
        <Row onClick={() => to('drills')} current={v === 'drills' || v.startsWith('drill:')} mark={<Dot state={drillsDone === 10 ? 'done' : drillsDone ? 'tried' : 'none'} n={0} />}
          title="Python refresh" side={`${drillsDone}/10`} />
        <div className="m-group">Lessons</div>
        {LESSONS.map((l: { id: string; n: number; title: string }) => {
          const it = item(s, l.id); const done = passed(it);
          return <Row key={l.id} onClick={() => to(l.id)} current={v === l.id} mark={<Dot state={done ? 'done' : it.best || it.stage > 0 ? 'tried' : 'none'} n={l.n} />}
            title={l.title} side={done ? 'Done' : it.best ? `${it.best.pass}/${it.best.total}` : it.stage > 0 ? `Step ${Math.min(it.stage + 1, 5)} of 5` : ''} />;
        })}
        <SheetFoot canInstall={canInstall} />
      </NavSheet>
      <NavSheet open={sheet === 'practice'} label="Practice" onClose={() => setSheet(null)}>
        <div className="m-sheet-title">Practice</div>
        <Row onClick={() => to('mock')} current={v === 'mock'} mark={ROWS.mock} title="Mock OA" sub="Real conditions" side={s.mock ? 'Running' : ''} />
        <Row onClick={() => to('free')} current={v === 'free'} mark={ROWS.free} title="Free practice" sub="Bring your own problem" />
        <Row onClick={() => to('lc')} current={v === 'lc'} mark={ROWS.lc} title="LeetCode list" sub="Extra repetitions" side={`${lcDone}/${LC.length}`} />
        <div className="m-group">Interview</div>
        <Row onClick={() => to('kit')} current={v === 'kit'} mark={ROWS.kit} title="Interview kit" sub="Everything the interview checks" />
        <Row onClick={() => to('sheet')} current={v === 'sheet'} mark={ROWS.sheet} title="Cheat sheet" sub="Read this the morning of the test" />
        <SheetFoot canInstall={canInstall} />
      </NavSheet>

      <nav aria-label="Sections" className="m-tabs lg:hidden">
        {([['start', 'Home'], ['learn', 'Learn'], ['practice', 'Practice'], ['cards', 'Cards'], ['progress', 'Progress']] as [Tab, string][]).map(([t, label]) => {
          const opens = t === 'learn' || t === 'practice';
          return (
            <button key={t} onClick={() => tap(t)} data-lit={lit === t} aria-current={!opens && active === t ? 'page' : undefined}
              aria-haspopup={opens ? 'dialog' : undefined} aria-expanded={opens ? sheet === t : undefined} className="m-tab">
              <span className="m-tab-ic">{ICONS[t]}{t === 'cards' && due > 0 && <span className="m-badge t-num" aria-label={`${due} due`}>{due}</span>}</span>
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

function NavSheet({ open, label, onClose, children }: { open: boolean; label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const swipe = useSwipeDown(ref, onClose);
  useEffect(() => { if (open) requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-current="page"], button')?.focus({ preventScroll: true })); }, [open]);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={label} inert={!open} data-open={open} className="m-sheet lg:hidden">
      <div className="m-grab" {...swipe}><span /></div>
      <div className="m-sheet-body">{children}</div>
    </div>
  );
}

function Row({ title, sub, side, mark, current, onClick }: { title: string; sub?: string; side?: string; mark: React.ReactNode; current?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-current={current ? 'page' : undefined} className="m-row group">
      <span className="m-mark flex w-6 shrink-0 justify-center">{mark}</span>
      <span className="min-w-0 flex-1"><span className="block truncate">{title}</span>{sub && <span className="block truncate text-[13px] text-mute">{sub}</span>}</span>
      {side && <span className="t-num shrink-0 text-[12.5px] text-mute">{side}</span>}
    </button>
  );
}

function Dot({ state, n }: { state: 'done' | 'tried' | 'none'; n: number }) {
  return state === 'done' ? <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_rgb(255_140_70/0.55)]" />
    : state === 'tried' ? <span className="h-2 w-2 rounded-full border border-accent" />
    : <span className="rail-n t-num text-[11.5px] text-faint">{String(n).padStart(2, '0')}</span>;
}

function SheetFoot({ canInstall }: { canInstall: boolean }) {
  const app = useInApp();
  if (app) return null;
  return (
    <div className="mt-5 space-y-3 border-t border-line px-2 pt-4">
      <AccountChip />
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center">
          <a href="/" className="m-hit inline-flex items-center px-2 text-[14px] text-mute transition hover:text-text">About Mochi</a>
          <button onClick={() => go('key')} className="m-hit inline-flex cursor-pointer items-center px-2 text-[14px] text-mute transition hover:text-text">Claude key</button>
        </span>
        {canInstall && <button onClick={installApp} className="pill text-accent">Install app</button>}
      </div>
    </div>
  );
}
