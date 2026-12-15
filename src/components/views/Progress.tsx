'use client';
import { course } from '@/lib/course';
import { useAppState } from '@/lib/store';
import { go } from '../Rail';
import { CARDS } from '@/lib/cards';

const pc = (x: number) => `${Math.round(x * 100)}%`;
function Bar({ v, thin }: { v: number; thin?: boolean }) {
  return <div className={`${thin ? 'h-[3px]' : 'h-[6px]'} overflow-hidden rounded-full bg-line`}><div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: pc(v) }} /></div>;
}

export default function Progress() {
  const s = useAppState();
  const c = course(s);
  const mastered = CARDS.filter((k) => (s.review[k.id]?.box || 0) >= 4).length;
  return (
    <div className="mx-auto max-w-[900px] px-14 pb-24 pt-14">
      <div className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-mute">Progress</div>
      <div className="mt-4 flex items-end gap-6">
        <div className="font-display text-[96px] font-extrabold leading-[0.85] tracking-tight">{c.pct}<span className="text-accent">%</span></div>
        <div className="pb-2 text-[15px] leading-relaxed text-mute">of the course complete.<br />Next up: <button onClick={() => go(c.next.view)} className="text-accent hover:underline cursor-pointer">{c.next.label}</button></div>
      </div>
      <div className="mt-10 grid grid-cols-4 gap-3">
        {c.parts.map((p) => (
          <div key={p.key} className="rounded-2xl border border-line bg-panel p-4">
            <div className="text-[12.5px] text-mute">{p.label}</div>
            <div className="mt-1 font-display text-[28px] font-extrabold">{pc(p.got / p.of)}</div>
            <div className="mt-3"><Bar v={p.got / p.of} thin /></div>
            <div className="mt-2 font-mono text-[11px] text-faint">{p.key === 'lessons' || p.key === 'refresh' ? `${Math.floor(p.got + 1e-9) === p.got ? p.got : p.got.toFixed(1)} of ${p.of}` : `${p.got} of ${p.of}`}{p.weight > 1 ? ' · counts 3×' : ''}</div>
          </div>
        ))}
      </div>

      <h2 className="mt-14 font-display text-[22px] font-bold">Lessons</h2>
      <div className="mt-4 divide-y divide-line border-y border-line">
        {c.lessons.map((l) => (
          <button key={l.id} onClick={() => go(l.id)} className="grid w-full grid-cols-[36px_1fr_220px_56px] items-center gap-4 py-3.5 text-left hover:bg-white/[0.02] cursor-pointer">
            <span className="font-mono text-[12px] text-faint">{String(l.n).padStart(2, '0')}</span>
            <span className="text-[15px]">{l.title}<span className="ml-3 text-[12.5px] text-mute">{l.done ? 'all tests pass' : l.it.best ? `best ${l.it.best.pass}/${l.it.best.total} tests` : l.it.stage ? `reading, step ${Math.min(l.it.stage + 1, 5)} of 5` : 'not started'}</span></span>
            <Bar v={l.pct} />
            <span className={`text-right font-mono text-[13px] ${l.done ? 'text-accent' : 'text-mute'}`}>{pc(l.pct)}</span>
          </button>
        ))}
      </div>

      <h2 className="mt-14 font-display text-[22px] font-bold">Python refresh</h2>
      <div className="mt-4 grid grid-cols-5 gap-2">
        {c.drills.map((d, i) => (
          <button key={d.id} onClick={() => go('drill:' + d.id)} className={`rounded-xl border p-3 text-left transition hover:border-[#3a3a3d] cursor-pointer ${d.done ? 'border-accent/40 bg-accent/[0.06]' : 'border-line bg-panel'}`}>
            <div className="font-mono text-[11px] text-faint">{String(i + 1).padStart(2, '0')}</div>
            <div className="mt-1 truncate text-[13.5px]">{d.title}</div>
            <div className="mt-2"><Bar v={d.pct} thin /></div>
          </button>
        ))}
      </div>

      <div className="mt-14 grid grid-cols-2 gap-6">
        <div>
          <h2 className="font-display text-[22px] font-bold">LeetCode list</h2>
          <div className="mt-2 text-[14px] text-mute">{c.lcDone} of {c.lc.length} marked solved. {c.lc.filter((x) => x.status === 'Review again').length ? `${c.lc.filter((x) => x.status === 'Review again').length} to review again.` : ''}</div>
          <div className="mt-4 flex flex-wrap gap-1.5">{c.lc.map((x) => <span key={x.slug} title={x.title} className={`h-3 w-3 rounded-[3px] ${x.status === 'Solved' ? 'bg-accent' : x.status === 'To do' ? 'bg-line' : 'bg-accent/40'}`} />)}</div>
          <button onClick={() => go('lc')} className="mt-4 text-[13.5px] text-accent hover:underline cursor-pointer">Open the list</button>
        </div>
        <div>
          <h2 className="font-display text-[22px] font-bold">Mock OAs and cards</h2>
          <div className="mt-2 text-[14px] text-mute">{s.mocks.length ? s.mocks.map((m) => `${m.names}: ${m.score}`).join(' · ') : 'No mock OA yet. Do one after lesson 6.'}</div>
          <div className="mt-2 text-[14px] text-mute">{mastered} of {CARDS.length} pattern cards mastered.</div>
          <button onClick={() => go('mock')} className="mt-4 text-[13.5px] text-accent hover:underline cursor-pointer">Start a mock OA</button>
        </div>
      </div>
    </div>
  );
}
