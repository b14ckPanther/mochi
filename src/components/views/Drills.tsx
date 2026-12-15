'use client';
import { useState } from 'react';
import { DRILLS } from '@/lib/content';
import { item, passed, useAppState } from '@/lib/store';
import { react } from '@/lib/teacher';
import Workbench from '../Workbench';
import { go } from '../Rail';
import { Btn, H1, Html, DifficultyRow } from '../ui';

type D = (typeof DRILLS)[number];
export function DrillList() {
  const s = useAppState();
  const next = DRILLS.find((d: D) => !passed(item(s, 'd_' + d.id))) || DRILLS[0];
  return (
    <div className="pb-32">
      <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-mute">Lesson 0</div>
      <H1>Python refresh</H1>
      <p className="max-w-[640px] text-[17px] leading-relaxed text-text/85">Ten small drills to get your hands writing code again without autocomplete. About 30 to 40 minutes. Type everything yourself. Forgot the syntax? Peek, or ask Mochi. That's what this part is for.</p>
      <div className="mt-10 max-w-[760px] divide-y divide-line border-y border-line">
        {DRILLS.map((d: D) => { const it = item(s, 'd_' + d.id); return (
          <button key={d.id} onClick={() => go('drill:' + d.id)} className="flex w-full items-center gap-6 py-4 text-left transition hover:bg-panel/60 cursor-pointer">
            <span className="w-8 font-mono text-[13px] text-faint">{String(d.n).padStart(2, '0')}</span>
            <span className="flex-1 text-[15.5px]">{d.title}</span>
            <code className="font-mono text-[13px] text-mute">{d.skill}</code>
            <span className={`w-16 text-right text-[13px] ${passed(it) ? 'text-accent' : it.best ? 'text-mute' : 'text-faint'}`}>{passed(it) ? 'Done' : it.best ? 'Tried' : ''}</span>
          </button>); })}
      </div>
      <div className="mt-8"><Btn tone="primary" onClick={() => go('drill:' + next.id)}>Start drill {next.n}</Btn></div>
    </div>
  );
}
export function Drill({ id }: { id: string }) {
  const d: D = DRILLS.find((x: D) => x.id === id);
  const [peek, setPeek] = useState(false);
  const s = useAppState(); const done = passed(item(s, 'd_' + id));
  return (
    <div className="pb-32">
      <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-mute">Python refresh · {d.n} of 10 · {d.skill}</div>
      <DifficultyRow d="easy" />
      <H1>{d.title}</H1>
      <Html html={d.statement} className="max-w-[720px] text-[16px]" />
      <div className="my-5"><button onClick={() => setPeek(!peek)} className="text-[14px] text-accent hover:underline cursor-pointer">{peek ? 'Hide the syntax' : 'Peek at the syntax'}</button>
        {peek && <pre className="rise mt-3 max-w-[640px] whitespace-pre-wrap rounded-xl border border-line bg-[#0e0e0f] px-5 py-4 font-mono text-[15px]">{d.peek}</pre>}</div>
      <Workbench g={{ id: d.id, samples: d.samples, gen: d.gen, ref: d.ref }} stateId={'d_' + d.id} stub={d.stub} title={d.title} timer={false} onAllPass={() => react('celebrate', 4000)} />
      <div className="mt-6 flex gap-2">
        <Btn onClick={() => go('drills')}>All drills</Btn>
        {d.n < 10 && <Btn tone={done ? 'primary' : 'plain'} onClick={() => go('drill:' + DRILLS[d.n].id)}>Next drill</Btn>}
        {d.n === 10 && done && <Btn tone="primary" onClick={() => go('top_products')}>Start lesson 1</Btn>}
      </div>
    </div>
  );
}
