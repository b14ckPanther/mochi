'use client';
import { useState } from 'react';
import { DRILLS } from '@/lib/content';
import { item, passed, useAppState } from '@/lib/store';
import { react } from '@/lib/teacher';
import Workbench from '../Workbench';
import { go } from '../Rail';
import { Btn, H1, Html, DifficultyRow, Kicker } from '../ui';

type D = (typeof DRILLS)[number];
export function DrillList() {
  const s = useAppState();
  const next = DRILLS.find((d: D) => !passed(item(s, 'd_' + d.id))) || DRILLS[0];
  return (
    <div className="pb-32">
      <Kicker>Lesson 0</Kicker>
      <H1>Python refresh</H1>
      <p className="t-lead max-w-[640px]">Ten small drills to get your hands writing code again without autocomplete. About 30 to 40 minutes. Type everything yourself. Forgot the syntax? Peek, or ask Mochi. That's what this part is for.</p>
      <div className="rows mt-12 max-w-[820px]">
        {DRILLS.map((d: D) => { const it = item(s, 'd_' + d.id); const isNext = d.id === next.id && !passed(it); return (
          <button key={d.id} onClick={() => go('drill:' + d.id)} className={`group relative flex w-full items-center gap-6 py-[18px] pl-2 pr-3 text-left transition duration-300 cursor-pointer hover:bg-white/[0.02] ${isNext ? 'bg-[radial-gradient(70%_140%_at_0%_50%,rgb(255_164_94/0.08),transparent_70%)]' : ''}`}>
            <span className={`t-num w-8 text-[13px] transition-colors ${isNext ? 'text-hot' : 'text-faint group-hover:text-hot'}`}>{String(d.n).padStart(2, '0')}</span>
            <span className={`flex-1 font-display text-[20px] font-extrabold leading-tight tracking-[-0.018em] transition-colors max-sm:text-[17px] ${passed(it) ? 'text-soft' : 'text-text'}`}>{d.title}</span>
            <code className="font-mono text-[13px] text-mute max-sm:hidden">{d.skill}</code>
            <span className={`flex w-16 items-center justify-end gap-2 text-right text-[13px] ${passed(it) ? 'text-hot' : it.best ? 'text-mute' : 'text-faint'}`}>{passed(it) && <span className="glow-dot !h-1.5 !w-1.5" />}{passed(it) ? 'Done' : it.best ? 'Tried' : ''}</span>
          </button>); })}
      </div>
      <div className="mt-10"><Btn tone="primary" onClick={() => go('drill:' + next.id)}>Start drill {next.n}</Btn></div>
    </div>
  );
}
export function Drill({ id }: { id: string }) {
  const d: D = DRILLS.find((x: D) => x.id === id);
  const [peek, setPeek] = useState(false);
  const s = useAppState(); const done = passed(item(s, 'd_' + id));
  return (
    <div className="pb-32">
      <Kicker><span>Python refresh</span><span className="text-faint">·</span><span>{d.n} of 10</span><span className="text-faint">·</span><code className="font-mono text-[13.5px]">{d.skill}</code></Kicker>
      <H1>{d.title}</H1>
      <DifficultyRow d="easy" />
      <Html html={d.statement} className="max-w-[720px] text-[16.5px] text-text/90" />
      <div className="mb-8 mt-6"><Btn size="sm" tone="ghost" aria-expanded={peek} onClick={() => setPeek(!peek)} className="!px-0 !text-hot hover:!bg-transparent hover:underline">{peek ? 'Hide the syntax' : 'Peek at the syntax'}</Btn>
        {peek && <pre className="rise well mt-3 max-w-[680px] whitespace-pre-wrap px-5 py-4 font-mono text-[15px] leading-relaxed">{d.peek}</pre>}</div>
      <Workbench g={{ id: d.id, samples: d.samples, gen: d.gen, ref: d.ref }} stateId={'d_' + d.id} stub={d.stub} title={d.title} pickLang={false} timer={false} onAllPass={() => react('celebrate', 4000)} />
      <div className="mt-10 flex flex-wrap gap-2">
        <Btn onClick={() => go('drills')}>All drills</Btn>
        {d.n < 10 && <Btn tone={done ? 'primary' : 'plain'} onClick={() => go('drill:' + DRILLS[d.n].id)}>Next drill</Btn>}
        {d.n === 10 && done && <Btn tone="primary" onClick={() => go('top_products')}>Start lesson 1</Btn>}
      </div>
    </div>
  );
}
