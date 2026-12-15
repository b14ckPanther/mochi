'use client';
import { DRILLS, LC, LESSONS } from '@/lib/content';
import { course } from '@/lib/course';
import { installApp, useCanInstall } from './Pwa';
import { SoundToggle } from './SoundToggle';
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
  const Row = ({ id, label, mark, active }: { id: string; label: string; mark: React.ReactNode; active?: boolean }) => (
    <button onClick={() => go(id)} className={`group flex w-full items-center gap-3 rounded-lg px-3 py-[7px] text-left text-[14px] transition cursor-pointer ${active ?? v === id ? 'bg-raise text-text' : 'text-mute hover:text-text'}`}>
      <span className="flex w-5 shrink-0 justify-center">{mark}</span><span className="truncate">{label}</span>
    </button>
  );
  const dot = (state: 'done' | 'tried' | 'open' | 'none', n?: number) =>
    state === 'done' ? <span className="h-2 w-2 rounded-full bg-accent" />
      : state === 'tried' ? <span className="h-2 w-2 rounded-full border border-accent" />
      : <span className="font-mono text-[11.5px] text-faint group-hover:text-mute">{n !== undefined ? String(n).padStart(2, '0') : ''}</span>;
  return (
    <nav className="fixed left-0 top-0 z-20 flex h-screen w-[256px] flex-col border-r border-line bg-ink px-3 py-6">
      <button onClick={() => go('start')} onDoubleClick={() => { window.location.href = '/'; }} className="mb-1 px-3 text-left cursor-pointer">
        <div className="font-display text-[22px] font-extrabold leading-none tracking-tight">Mochi</div>
        <div className="mt-1 text-[12.5px] text-mute">OA training</div>
      </button>
      <button onClick={() => go('progress')} className={`mx-3 mt-5 block w-[calc(100%-24px)] rounded-xl p-2 -m-2 text-left transition hover:bg-white/[0.03] cursor-pointer ${s.view === 'progress' ? 'bg-white/[0.04]' : ''}`} title="Open your progress">
        <div className="flex items-baseline justify-between"><span className="text-[12px] text-mute">Course complete</span><span className="font-display text-[20px] font-extrabold leading-none text-text">{pct}%</span></div>
        <div className="mt-2 flex h-[5px] gap-[2px] overflow-hidden rounded-full">
          {c.parts.map((p, i) => (
            <div key={p.key} className="h-full overflow-hidden bg-line" style={{ flex: p.of * p.weight }}><div className="h-full bg-accent transition-all duration-700" style={{ width: `${(p.got / p.of) * 100}%`, opacity: 1 - i * 0.15 }} /></div>))}
        </div>
        <div className="mt-1.5 text-[11px] text-faint">See your progress</div>
      </button>
      <div className="mx-3 mb-5 mt-4">
        <div className="flex items-baseline justify-between text-[12px]"><span className="text-mute">Level <span className="text-text">{level}</span></span><span className="font-mono text-faint">{xp} xp</span></div>
        <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${level >= 10 ? 100 : (into / need) * 100}%` }} /></div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Row id="start" label="Home" mark={<span className="h-1 w-1 rounded-full bg-mute" />} />
        <Row id="drills" label={`Python refresh · ${drillsDone}/10`} mark={dot(drillsDone === 10 ? 'done' : drillsDone ? 'tried' : 'none', 0)} active={v === 'drills' || v.startsWith('drill:')} />
        <div className="mb-1 mt-5 px-3 text-[11px] uppercase tracking-[0.16em] text-faint">Lessons</div>
        {LESSONS.map((l: { id: string; n: number; title: string }) => { const it = item(s, l.id); return <Row key={l.id} id={l.id} label={l.title} mark={dot(passed(it) ? 'done' : it.best || it.stage > 0 ? 'tried' : 'none', l.n)} />; })}
        <div className="mb-1 mt-5 px-3 text-[11px] uppercase tracking-[0.16em] text-faint">Practice</div>
        <Row id="mock" label="Mock OA" mark={dot('none')} />
        <Row id="free" label="Free practice" mark={dot('none')} />
        <Row id="cards" label={`Pattern cards · ${LESSONS.filter((l: { id: string }) => passed(item(s, l.id))).length}/10`} mark={dot('none')} />
        <Row id="lc" label="LeetCode list" mark={dot('none')} />
        <div className="mb-1 mt-5 px-3 text-[11px] uppercase tracking-[0.16em] text-faint">Interview</div>
        <Row id="kit" label="Interview kit" mark={dot('none')} />
        <Row id="sheet" label="Cheat sheet" mark={dot('none')} />
      </div>
      <div className="flex items-center justify-between px-3 pt-3"><SoundToggle /><div className="flex items-center gap-3">{canInstall && <button onClick={installApp} className="rounded-full border border-accent/40 px-2.5 py-1 text-[12px] text-accent transition hover:bg-accent/10 cursor-pointer">Install app</button>}<a href="/" className="text-[12px] text-faint transition hover:text-text">About Mochi</a></div></div>
    </nav>
  );
}
