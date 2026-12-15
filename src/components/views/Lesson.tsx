'use client';
import { useEffect, useMemo, useState } from 'react';
import { CX, LESSONS } from '@/lib/content';
import { item, updItem, useAppState } from '@/lib/store';
import { ask, react } from '@/lib/teacher';
import { play } from '@/lib/sfx';
import Workbench from '../Workbench';
import { Btn, H1, H2, Html, DifficultyRow } from '../ui';

const STAGES = ['Why it matters', 'The idea', 'Watch it run', 'Quick check', 'Your turn'];
type L = (typeof LESSONS)[number];

export default function Lesson({ id }: { id: string }) {
  const s = useAppState();
  const l: L = LESSONS.find((x: L) => x.id === id);
  const it = item(s, id);
  const stage = Math.min(it.stage, 4);
  const steps = useMemo(() => l.trace(), [l]);
  const [k, setK] = useState(0);
  useEffect(() => setK(0), [id]);
  const advance = (n: number) => { updItem(id, (x) => { x.stage = Math.max(x.stage, n); }); react('happy', 2500); setTimeout(() => document.getElementById('st' + n)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };
  const cx = CX[id];

  return (
    <article className="pb-32">
      <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-mute">Lesson {l.n} of 10 · {l.pattern}</div>
      <DifficultyRow d={l.diff} like={l.like} />
      <H1>{l.title}</H1>
      <div className="mb-10 mt-6 flex gap-1.5">
        {STAGES.map((t, i) => (
          <div key={t} className="flex-1">
            <div className={`h-[3px] rounded-full transition-colors duration-500 ${i < stage ? 'bg-text/70' : i === stage ? 'bg-accent' : 'bg-line'}`} />
            <div className={`mt-2 text-[12px] ${i === stage ? 'text-text' : 'text-mute'}`}>{t}</div>
          </div>
        ))}
      </div>

      <section id="st0" className="rise">
        <p className="max-w-[680px] font-display text-[26px] font-bold leading-snug tracking-[-0.005em] text-text/95" dangerouslySetInnerHTML={{ __html: l.why }} />
      </section>

      {stage >= 1 && <section id="st1" className="rise">
        <H2>The idea</H2>
        <Html html={l.idea} className="max-w-[720px] text-[16.5px] text-text/90" />
        <div className="mt-6 grid max-w-[760px] grid-cols-[120px_1fr] gap-x-6 gap-y-3 border-t border-line pt-5 text-[15px]">
          <span className="text-mute">Brute force</span><span>{cx.brute}</span>
          <span className="text-mute">Better</span><span className="text-accent">{cx.best}</span>
          <span className="text-mute">Why</span><span>{cx.say}</span>
        </div>
      </section>}

      {stage >= 2 && <section id="st2" className="rise">
        <H2>Watch it run</H2>
        <p className="mb-4 text-[14px] text-mute">Before each click, guess what happens next.</p>
        <div className="rounded-2xl border border-line bg-panel p-7">
          <div key={k} className="rise min-h-[90px] overflow-x-auto" dangerouslySetInnerHTML={{ __html: steps[k].html }} />
          <pre className="mt-2 whitespace-pre-wrap font-mono text-[14.5px] text-accent/90">{steps[k].vars}</pre>
          <p key={'s' + k} className="rise mt-4 border-l-2 border-accent pl-4 text-[15.5px] leading-relaxed">{steps[k].say}</p>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Btn size="sm" onClick={() => setK(k - 1)} disabled={k === 0}>Back</Btn>
          <Btn size="sm" tone="primary" onClick={() => setK(k + 1)} disabled={k >= steps.length - 1}>Next step</Btn>
          <span className="ml-2 text-[12.5px] text-mute">{k + 1} / {steps.length}</span>
        </div>
      </section>}

      {stage >= 3 && <section id="st3" className="rise">
        <H2>Quick check</H2>
        <p className="mb-4 max-w-[700px] text-[17px]">{l.quiz.q}</p>
        <div className="grid max-w-[700px] gap-2">
          {l.quiz.opts.map((o: string, i: number) => {
            const chosen = it.quiz === i; const right = it.quiz !== null && i === l.quiz.ans;
            return <button key={i} onClick={() => { updItem(id, (x) => { x.quiz = i; }); react(i === l.quiz.ans ? 'celebrate' : 'encourage', 3500); play(i === l.quiz.ans ? 'pass' : 'fail'); }}
              className={`rounded-xl border px-5 py-3.5 text-left text-[15px] transition cursor-pointer ${right ? 'border-good/60 bg-good/10' : chosen ? 'border-bad/60 bg-bad/10' : 'border-line bg-panel hover:border-[#3a3a3d]'}`}>{o}</button>;
          })}
        </div>
        {it.quiz !== null && <p className="rise mt-4 max-w-[700px] border-l-2 border-accent pl-4 text-[15px] leading-relaxed"><span className="font-medium">{it.quiz === l.quiz.ans ? 'Right. ' : 'Not quite. '}</span>{l.quiz.why}</p>}
      </section>}

      {stage >= 4 && <section id="st4" className="rise">
        <H2>Your turn</H2>
        <div className="rounded-2xl border border-line bg-panel p-6"><Html html={l.statement} className="text-[15.5px]" /></div>

        <h3 className="mb-2 mt-8 text-[15px] font-medium">Your approach <span className="font-normal text-mute">· any language, pseudocode is fine</span></h3>
        <textarea value={it.approach} onChange={(e) => updItem(id, (x) => { x.approach = e.target.value; })} rows={4}
          placeholder="go through the list once... keep a dict of... if ... then ..."
          className="w-full rounded-2xl border border-line bg-[#0e0e0f] px-5 py-4 font-mono text-[15px] leading-relaxed outline-none placeholder:text-faint focus:border-[#3a3a3d]" />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Btn size="sm" onClick={() => { if (!it.approach.trim()) return; ask(s.view, "Here is my approach. Does the idea work? Is it fast enough? Don't write the code for me.", 'Check my approach'); }} disabled={!it.approach.trim()}>Check my approach with Mochi</Btn>
          <Btn size="sm" tone="ghost" disabled={it.hints >= 3} onClick={() => { updItem(id, (x) => { x.hints++; }); react('thinking', 2500); play('hint'); }}>Unlock a hint · {it.hints}/3</Btn>
        </div>
        {it.hints > 0 && <div className="mt-3 space-y-2">{l.hints.slice(0, it.hints).map((h: string, i: number) => <div key={i} className="rise rounded-xl border border-dashed border-line px-4 py-3 text-[14.5px]"><span className="mr-2 text-mute">Hint {i + 1}</span><span className="prose-t" dangerouslySetInnerHTML={{ __html: h }} /></div>)}</div>}

        <div className="mt-8"><Workbench g={{ id: l.id, samples: l.samples, gen: l.gen }} stateId={id} stub={l.stub} title={l.title} isLesson /></div>

        <h3 className="mb-1 mt-10 text-[15px] font-medium">Say it like in the interview</h3>
        <p className="mb-2 text-[13.5px] text-mute">Time and space complexity, and one sentence of why. Interviewers always ask.</p>
        <textarea value={it.explain} onChange={(e) => updItem(id, (x) => { x.explain = e.target.value; })} rows={3}
          placeholder="Time: O(…) because …   Space: O(…) because …"
          className="w-full rounded-2xl border border-line bg-[#0e0e0f] px-5 py-4 font-mono text-[15px] leading-relaxed outline-none placeholder:text-faint focus:border-[#3a3a3d]" />
        <div className="mt-2"><Btn size="sm" disabled={!it.explain.trim()} onClick={() => ask(s.view, 'Check my complexity explanation, the way an interviewer would hear it.', 'Check my complexity')}>Check it with Mochi</Btn></div>
      </section>}

      {stage < 3 && <div className="mt-10"><Btn tone="primary" onClick={() => advance(stage + 1)}>{['I see why. Show me the idea', 'Got it. Show me it running', 'Done watching. Quick check'][stage]}</Btn></div>}
      {stage === 3 && it.quiz !== null && <div className="mt-8"><Btn tone="primary" onClick={() => advance(4)}>Let me solve it</Btn></div>}
    </article>
  );
}
