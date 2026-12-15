'use client';
import { DRILLS, LC, LESSONS } from '@/lib/content';
import { course } from '@/lib/course';
import { installApp, useCanInstall } from './Pwa';
import { SoundToggle } from './SoundToggle';
import { Sprout } from './ui';
import { useEffect, useRef, useState } from 'react';
import { play } from '@/lib/sfx';
import { item, passed, setState, useAppState, xpOf } from '@/lib/store';

export function go(v: string) { play('click'); setState((s) => { s.view = v; }); window.scrollTo({ top: 0 }); }

export default function Rail() {
  const canInstall = useCanInstall();
  const s = useAppState();
  const v = s.view;
  const { xp, level, into, need } = xpOf(s, LESSONS.map((l: { id: string }) => l.id), DRILLS.map((d: { id: string }) => d.id));
  const drillsDone = DRILLS.filter((d: { id: string }) => passed(item(s, 'd_' + d.id))).length;
  const c = course(s); const pct = c.pct;
  // on narrow screens the rail is a strip: keep the current page in view
  useEffect(() => { if (window.innerWidth < 1024) document.querySelector('nav [aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [v]);
  const lvl = useRef(level); const [up, setUp] = useState(0);
  useEffect(() => { if (level > lvl.current) setUp((n) => n + 1); lvl.current = level; }, [level]);
  const Row = ({ id, label, mark, active }: { id: string; label: string; mark: React.ReactNode; active?: boolean }) => (
    <button onClick={() => go(id)} aria-current={(active ?? v === id) ? 'page' : undefined} className="rail-row group max-lg:w-auto max-lg:shrink-0 max-lg:whitespace-nowrap">
      <span className="flex w-5 shrink-0 justify-center">{mark}</span><span className="truncate">{label}</span>
    </button>
  );
  const dot = (state: 'done' | 'tried' | 'open' | 'none', n?: number) =>
    state === 'done' ? <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_rgb(255_140_70/0.55)]" />
      : state === 'tried' ? <span className="h-2 w-2 rounded-full border border-accent" />
      : <span className="rail-n group-hover:text-mute">{n !== undefined ? String(n).padStart(2, '0') : ''}</span>;
  const Group = ({ children }: { children: React.ReactNode }) => <div className="rail-group max-lg:hidden">{children}</div>;
  return (
    <nav aria-label="Course" className="z-20 flex bg-ink lg:fixed lg:left-0 lg:top-0 lg:h-screen lg:w-[var(--rail)] lg:flex-col lg:px-3 lg:pb-5 lg:pt-6 lg:shadow-[inset_-1px_0_0_rgb(242_233_221/0.07)] max-lg:sticky max-lg:top-0 max-lg:flex-col max-lg:gap-2 max-lg:bg-ink/90 max-lg:px-4 max-lg:pb-2 max-lg:pt-3 max-lg:backdrop-blur-xl max-lg:shadow-[inset_0_-1px_0_rgb(242_233_221/0.08)]">
      <div className="flex items-center justify-between lg:block">
        <button onClick={() => go('start')} onDoubleClick={() => { window.location.href = '/'; }} className="flex items-center gap-2.5 rounded-xl px-3 py-1 text-left cursor-pointer">
          <Sprout size={19} />
          <span className="font-display text-[22px] font-extrabold leading-none tracking-[-0.02em]">Mochi</span>
        </button>
        <div className="flex items-center gap-2 lg:hidden">
          <button onClick={() => go('progress')} className="t-num rounded-full px-2 py-1 text-[13px] text-soft cursor-pointer">{pct}% · level {level}</button>
          <SoundToggle />
          <a href="/" className="px-1 text-[12.5px] text-mute transition hover:text-text">About</a>
          {canInstall && <button onClick={installApp} className="pill py-1 text-[12px] text-accent">Install</button>}
        </div>
      </div>
      <button onClick={() => go('progress')} aria-current={s.view === 'progress' ? 'page' : undefined} className={`group mt-6 block rounded-2xl px-3 py-3 text-left transition hover:bg-white/[0.03] cursor-pointer max-lg:hidden ${s.view === 'progress' ? 'bg-white/[0.035]' : ''}`} title="Open your progress">
        <div className="flex items-end justify-between"><span className="pb-1 text-[13px] text-mute">Course complete</span><span className="font-display text-[34px] font-extrabold leading-[0.8] tracking-[-0.04em] text-text">{pct}<span className="text-[20px] text-mute">%</span></span></div>
        <div className="mt-3 flex h-[4px] gap-[3px]">
          {c.parts.map((p) => (
            <div key={p.key} className="h-full overflow-hidden rounded-full bg-line" style={{ flex: p.of * p.weight }}><div className="h-full rounded-full bg-gradient-to-r from-accent to-hot shadow-[0_0_8px_rgb(255_140_70/0.6)] transition-all duration-700" style={{ width: `${(p.got / p.of) * 100}%` }} /></div>))}
        </div>
        <div className="mt-3 flex items-baseline justify-between text-[12.5px]"><span className="text-mute">Level <span key={up} className={`inline-block font-medium text-text ${up ? 'level-up' : ''}`}>{level}</span></span><span className="t-num text-faint">{xp} xp</span></div>
        <div className="mt-1.5 h-[2px] overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-soft/70 transition-all duration-700" style={{ width: `${level >= 10 ? 100 : (into / need) * 100}%` }} /></div>
      </button>
      <div className="min-h-0 flex-1 lg:mt-4 lg:overflow-y-auto lg:pl-3 lg:-ml-3 max-lg:-mx-4 max-lg:flex max-lg:gap-1 max-lg:overflow-x-auto max-lg:px-4 max-lg:pb-1">
        <Row id="start" label="Home" mark={<span className="h-1 w-1 rounded-full bg-mute" />} />
        <Row id="drills" label={`Python refresh · ${drillsDone}/10`} mark={dot(drillsDone === 10 ? 'done' : drillsDone ? 'tried' : 'none', 0)} active={v === 'drills' || v.startsWith('drill:')} />
        <Group>Lessons</Group>
        {LESSONS.map((l: { id: string; n: number; title: string }) => { const it = item(s, l.id); return <Row key={l.id} id={l.id} label={l.title} mark={dot(passed(it) ? 'done' : it.best || it.stage > 0 ? 'tried' : 'none', l.n)} />; })}
        <Group>Practice</Group>
        <Row id="mock" label="Mock OA" mark={dot('none')} />
        <Row id="free" label="Free practice" mark={dot('none')} />
        <Row id="cards" label={`Pattern cards · ${LESSONS.filter((l: { id: string }) => passed(item(s, l.id))).length}/10`} mark={dot('none')} />
        <Row id="lc" label="LeetCode list" mark={dot('none')} />
        <Group>Interview</Group>
        <Row id="kit" label="Interview kit" mark={dot('none')} />
        <Row id="sheet" label="Cheat sheet" mark={dot('none')} />
      </div>
      <div className="flex items-center justify-between px-3 pt-4 max-lg:hidden"><SoundToggle /><div className="flex items-center gap-3">{canInstall && <button onClick={installApp} className="pill py-1 text-[12px] text-accent">Install app</button>}<a href="/" className="text-[12.5px] text-mute transition hover:text-text">About Mochi</a></div></div>
    </nav>
  );
}
