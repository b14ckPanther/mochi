'use client';
import { course } from '@/lib/course';
import { useAppState } from '@/lib/store';
import { go } from '../Rail';
import { CARDS } from '@/lib/cards';
import { Kicker } from '../ui';

const pc = (x: number) => `${Math.round(x * 100)}%`;
function Bar({ v, thin }: { v: number; thin?: boolean }) {
  return <div className={`meter ${thin ? '!h-[3px]' : ''}`}><i style={{ width: pc(v) }} /></div>;
}

export default function Progress() {
  const s = useAppState();
  const c = course(s);
  const mastered = CARDS.filter((k) => (s.review[k.id]?.box || 0) >= 4).length;
  return (
    <div className="pb-16">
      <Kicker>Progress</Kicker>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div className="font-display text-[clamp(96px,22cqi,168px)] font-extrabold leading-[0.8] tracking-[-0.055em] tabular-nums">{c.pct}<span className="text-[0.5em] tracking-[-0.03em] text-faint">%</span></div>
        <div className="pb-2 text-[16px] leading-relaxed text-mute">of the course complete.<br />Next up: <button onClick={() => go(c.next.view)} className="text-text underline decoration-hot/60 underline-offset-[6px] transition hover:decoration-hot cursor-pointer">{c.next.label}</button></div>
      </div>
      <div className="mt-14 grid grid-cols-2 gap-x-8 gap-y-8 @min-[700px]:grid-cols-4">
        {c.parts.map((p) => (
          <div key={p.key} className="border-t border-line pt-4">
            <div className="text-[13px] text-mute">{p.label}</div>
            <div className="mt-2 font-display text-[36px] font-extrabold leading-none tracking-[-0.035em]">{pc(p.got / p.of)}</div>
            <div className="mt-3"><Bar v={p.got / p.of} thin /></div>
            <div className="t-num mt-2.5 text-[11.5px] text-faint">{p.key === 'lessons' || p.key === 'refresh' ? `${Math.floor(p.got + 1e-9) === p.got ? p.got : p.got.toFixed(1)} of ${p.of}` : `${p.got} of ${p.of}`}{p.weight > 1 ? ' · counts 3×' : ''}</div>
          </div>
        ))}
      </div>

      <h2 className="t-section mt-20">Lessons</h2>
      <div className="rows mt-6">
        {c.lessons.map((l) => (
          <button key={l.id} onClick={() => go(l.id)} className="group grid w-full grid-cols-[36px_1fr_56px] items-center gap-4 py-4 text-left transition hover:bg-white/[0.02] cursor-pointer @min-[640px]:grid-cols-[36px_1fr_200px_56px]">
            <span className={`t-num text-[12.5px] transition-colors ${l.done ? 'text-hot' : 'text-faint group-hover:text-hot'}`}>{String(l.n).padStart(2, '0')}</span>
            <span className="min-w-0"><span className="font-display text-[19px] font-extrabold tracking-[-0.015em]">{l.title}</span><span className="ml-3 text-[12.5px] text-mute max-sm:block max-sm:ml-0">{l.done ? 'all tests pass' : l.it.best ? `best ${l.it.best.pass}/${l.it.best.total} tests` : l.it.stage ? `reading, step ${Math.min(l.it.stage + 1, 5)} of 5` : 'not started'}</span></span>
            <span className="@max-[639px]:hidden"><Bar v={l.pct} /></span>
            <span className={`t-num text-right text-[13px] ${l.done ? 'lit' : 'text-mute'}`}>{pc(l.pct)}</span>
          </button>
        ))}
      </div>

      <h2 className="t-section mt-20">Python refresh</h2>
      <div className="mt-6 grid grid-cols-2 gap-2 @min-[560px]:grid-cols-5">
        {c.drills.map((d, i) => (
          <button key={d.id} onClick={() => go('drill:' + d.id)} className={`rounded-[16px] p-3.5 text-left transition duration-300 hover:bg-white/[0.05] cursor-pointer ${d.done ? 'sheet-lit' : 'sheet'}`}>
            <div className={`t-num text-[11.5px] ${d.done ? 'text-hot' : 'text-faint'}`}>{String(i + 1).padStart(2, '0')}</div>
            <div className="mt-1 truncate text-[13.5px]">{d.title}</div>
            <div className="mt-2"><Bar v={d.pct} thin /></div>
          </button>
        ))}
      </div>

      <div className="mt-20 grid gap-12 @min-[640px]:grid-cols-2">
        <div>
          <h2 className="t-section">LeetCode list</h2>
          <div className="mt-3 text-[14.5px] text-mute">{c.lcDone} of {c.lc.length} marked solved. {c.lc.filter((x) => x.status === 'Review again').length ? `${c.lc.filter((x) => x.status === 'Review again').length} to review again.` : ''}</div>
          <div className="mt-4 flex flex-wrap gap-1.5">{c.lc.map((x) => <span key={x.slug} title={x.title} className={`h-3 w-3 rounded-full ${x.status === 'Solved' ? 'bg-hot shadow-[0_0_8px_rgb(255_140_70/0.6)]' : x.status === 'To do' ? 'bg-white/[0.08]' : 'bg-accent/40'}`} />)}</div>
          <button onClick={() => go('lc')} className="btn btn-sm mt-6">Open the list</button>
        </div>
        <div>
          <h2 className="t-section">Mock OAs and cards</h2>
          <div className="mt-3 text-[14.5px] text-mute">{s.mocks.length ? s.mocks.map((m) => `${m.names}: ${m.score}`).join(' · ') : 'No mock OA yet. Do one after lesson 6.'}</div>
          <div className="mt-3 text-[14.5px] text-mute">{mastered} of {CARDS.length} pattern cards mastered.</div>
          <button onClick={() => go('mock')} className="btn btn-sm mt-6">Start a mock OA</button>
        </div>
      </div>
    </div>
  );
}
