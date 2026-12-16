'use client';
import { useEffect, useMemo, useState } from 'react';
import { CX, LESSONS } from '@/lib/content';
import { item, updItem, useAppState } from '@/lib/store';
import { ask, isAsking, lastAskError, outOfMessages, react, useLive } from '@/lib/teacher';
import { play } from '@/lib/sfx';
import { inApp } from '@/lib/appmode';
import Workbench from '../Workbench';
import { Btn, H1, H2, Html, DifficultyRow, Kicker, mdToHtml } from '../ui';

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
      <Kicker><span>Lesson {l.n} of 10</span><span className="text-faint">·</span><span>{l.pattern}</span></Kicker>
      <H1>{l.title}</H1>
      <DifficultyRow d={l.diff} like={l.like} />
      <ol className="mb-14 mt-9 flex gap-2" aria-label="Lesson stages">
        {STAGES.map((t, i) => (
          <li key={t} className="min-w-0 flex-1" aria-current={i === stage ? 'step' : undefined}>
            <div className="stage-bar" data-s={i < stage ? 'done' : i === stage ? 'now' : 'next'}><i /></div>
            <div className={`mt-2.5 text-[12.5px] transition-colors duration-500 ${i === stage ? 'whitespace-nowrap text-text' : `truncate max-sm:hidden ${i < stage ? 'text-soft' : 'text-faint'}`}`}><span className="t-num mr-1.5 text-[11.5px] text-faint max-sm:hidden">0{i + 1}</span>{t}</div>
          </li>
        ))}
      </ol>

      <section id="st0" className="stage-in">
        <p className="t-say max-w-[720px]" dangerouslySetInnerHTML={{ __html: l.why }} />
      </section>

      {stage >= 1 && <section id="st1" className="stage-in">
        <H2 n={2}>The idea</H2>
        <Html html={l.idea} className="max-w-[720px] text-[16.5px] text-text/90" />
        <dl className="rows mt-8 max-w-[760px] text-[15px]">
          <div className="grid grid-cols-[110px_1fr] gap-x-6 py-3.5"><dt className="text-mute">Brute force</dt><dd className="text-soft">{cx.brute}</dd></div>
          <div className="grid grid-cols-[110px_1fr] gap-x-6 py-3.5"><dt className="text-mute">Better</dt><dd className="lit font-medium">{cx.best}</dd></div>
          <div className="grid grid-cols-[110px_1fr] gap-x-6 py-3.5"><dt className="text-mute">Why</dt><dd className="text-soft">{cx.say}</dd></div>
        </dl>
      </section>}

      {stage >= 2 && <section id="st2" className="stage-in">
        <H2 n={3}>Watch it run</H2>
        <p className="-mt-1 mb-5 text-[14.5px] text-mute">Before each click, guess what happens next.</p>
        <div className="sheet p-7 max-sm:p-5">
          <div key={k} className="rise min-h-[90px] overflow-x-auto pt-1" dangerouslySetInnerHTML={{ __html: steps[k].html }} />
          <pre className="mt-2 whitespace-pre-wrap font-mono text-[14.5px] text-hot/90">{steps[k].vars}</pre>
          <p key={'s' + k} className="rise mt-5 border-l-2 border-hot/70 pl-4 text-[15.5px] leading-relaxed text-text">{steps[k].say}</p>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Btn size="sm" onClick={() => setK(k - 1)} disabled={k === 0}>Back</Btn>
          <Btn size="sm" tone="primary" onClick={() => setK(k + 1)} disabled={k >= steps.length - 1}>Next step</Btn>
          <span className="t-num ml-3 text-[13px] text-mute"><span className="text-text">{k + 1}</span> / {steps.length}</span>
        </div>
      </section>}

      {stage >= 3 && <section id="st3" className="stage-in">
        <H2 n={4}>Quick check</H2>
        <p className="mb-5 max-w-[700px] text-[17.5px] leading-relaxed">{l.quiz.q}</p>
        <div className="grid max-w-[720px] gap-2">
          {l.quiz.opts.map((o: string, i: number) => {
            const chosen = it.quiz === i; const right = it.quiz !== null && i === l.quiz.ans;
            return <button key={i} onClick={() => { updItem(id, (x) => { x.quiz = i; }); react(i === l.quiz.ans ? 'celebrate' : 'encourage', 3500); play(i === l.quiz.ans ? 'pass' : 'fail'); }}
              className={`group flex items-baseline gap-4 rounded-[18px] px-5 py-4 text-left text-[15px] transition duration-300 cursor-pointer ${right ? 'bg-good/[0.08] shadow-[inset_0_0_0_1px_rgb(159_201_154/0.5),0_0_30px_-10px_rgb(159_201_154/0.4)]' : chosen ? 'bg-bad/[0.07] shadow-[inset_0_0_0_1px_rgb(224_138_122/0.5)]' : 'sheet hover:bg-white/[0.05]'}`}><span className={`t-num text-[13px] ${right ? 'text-good' : chosen ? 'text-bad' : 'text-faint group-hover:text-hot'}`}>{String.fromCharCode(65 + i)}</span><span>{o}</span></button>;
          })}
        </div>
        {it.quiz !== null && <p className="rise mt-5 max-w-[720px] border-l-2 border-hot/70 pl-4 text-[15.5px] leading-relaxed text-soft"><span className="font-medium text-text">{it.quiz === l.quiz.ans ? 'Right. ' : 'Not quite. '}</span>{l.quiz.why}</p>}
      </section>}

      {stage >= 4 && <section id="st4" className="stage-in">
        <H2 n={5}>Your turn</H2>
        <div className="sheet-lit p-7 max-sm:p-5"><Html html={l.statement} className="text-[15.5px]" /></div>

        <h3 className="mb-3 mt-10 text-[15px] font-medium">Your approach <span className="font-normal text-mute">· any language, pseudocode is fine</span></h3>
        <textarea value={it.approach} onChange={(e) => updItem(id, (x) => { x.approach = e.target.value; })} rows={4}
          placeholder="go through the list once... keep a dict of... if ... then ..."
          className="field field-mono" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Btn size="sm" onClick={() => { if (!it.approach.trim()) return; ask(s.view, "Here is my approach. Does the idea work? Is it fast enough? Don't write the code for me.", 'Check my approach'); }} disabled={!it.approach.trim()}>Check my approach with Mochi</Btn>
          <Btn size="sm" tone="ghost" disabled={it.hints >= 3} onClick={() => { updItem(id, (x) => { x.hints++; }); react('thinking', 2500); play('hint'); }}>Unlock a hint · {it.hints}/3</Btn>
        </div>
        {it.hints > 0 && <div className="mt-4 space-y-2">{l.hints.slice(0, it.hints).map((h: string, i: number) => <div key={i} className="rise flex gap-3 rounded-[18px] bg-hot/[0.045] px-5 py-3.5 text-[14.5px] leading-relaxed shadow-[inset_0_0_0_1px_rgb(255_164_94/0.16)]"><span className="t-num shrink-0 pt-px text-[13px] text-hot">Hint {i + 1}</span><span className="prose-t" dangerouslySetInnerHTML={{ __html: h }} /></div>)}</div>}

        <div className="mt-12"><Workbench g={{ id: l.id, samples: l.samples, gen: l.gen }} stateId={id} stub={l.stub} title={l.title} isLesson /></div>

        <h3 className="mb-1 mt-14 font-display text-[22px] font-extrabold tracking-[-0.02em]">Say it like in the interview</h3>
        <p className="mb-4 text-[14px] text-mute">Time and space complexity, and one sentence of why. Interviewers always ask.</p>
        <textarea value={it.explain} onChange={(e) => updItem(id, (x) => { x.explain = e.target.value; })} rows={3}
          placeholder="Time: O(…) because …   Space: O(…) because …"
          className="field field-mono" />
        <ExplainCheck view={s.view} answer={it.explain} />
      </section>}

      {stage < 3 && <div className="mt-12"><Btn tone="primary" onClick={() => advance(stage + 1)}>{['I see why. Show me the idea', 'Got it. Show me it running', 'Done watching. Quick check'][stage]}</Btn></div>}
      {stage === 3 && it.quiz !== null && <div className="mt-10"><Btn tone="primary" onClick={() => advance(4)}>Let me solve it</Btn></div>}
    </article>
  );
}

/** Why an ask could not go out, in words the learner can act on. */
function whyNot(code: string | null): string {
  if (!code) return 'Mochi could not answer just now. Try again in a moment.';
  if (code === 'LIMIT_GUEST') return inApp() ? 'That was today\'s last free message. Mochi is back tomorrow.' : 'That was today\'s last free message. Sign in free for 15 a day, or come back tomorrow.';
  if (code === 'LIMIT_ACCOUNT') return 'That was all your Mochi messages for today. Mochi is back tomorrow.';
  if (code === 'BUSY_TODAY') return 'Mochi is resting for today. It\'s back tomorrow.';
  if (code === 'NO_KEY') return 'Mochi is not connected. Add your API key to .env.local.';
  return code;
}

/**
 * Checks the interview answer right here, under the box, so the feedback shows up
 * wherever Mochi is: in the panel, out on the page, or busy in a live session.
 */
function ExplainCheck({ view, answer }: { view: string; answer: string }) {
  const live = useLive();
  const [st, setSt] = useState<{ phase: 'idle' | 'thinking' | 'done' | 'error'; text: string }>({ phase: 'idle', text: '' });
  useEffect(() => setSt({ phase: 'idle', text: '' }), [view]);
  async function check() {
    const a = answer.trim(); if (!a) return;
    if (outOfMessages()) { setSt({ phase: 'error', text: whyNot(live.allowance?.plan === 'guest' ? 'LIMIT_GUEST' : 'LIMIT_ACCOUNT') }); return; }
    if (isAsking()) { setSt({ phase: 'error', text: 'Mochi is still answering your last question. Try again when it\'s done.' }); return; }
    setSt({ phase: 'thinking', text: '' });
    const reply = await ask(view, `Check my complexity explanation, the way an interviewer would hear it. My answer: "${a}"`, 'Check my complexity');
    setSt(reply ? { phase: 'done', text: reply } : { phase: 'error', text: whyNot(lastAskError()) });
  }
  const thinking = st.phase === 'thinking';
  const streamed = thinking ? live.stream.replace(/^\s*\[mood:\w+\]\s*/, '').replace(/\n?NOTE:[^\n]*$/, '').trim() : '';
  return (
    <div className="mt-3">
      <Btn size="sm" disabled={!answer.trim() || thinking} aria-busy={thinking} onClick={check}>{thinking ? 'Mochi is checking…' : st.phase === 'done' ? 'Check it again' : 'Check it with Mochi'}</Btn>
      <div aria-live="polite">
        {thinking && !streamed && <p className="pulse mt-4 text-[14px] text-mute">Mochi is reading your answer…</p>}
        {(streamed || st.phase === 'done') && <div className="rise mt-4 max-w-[720px] border-l-2 border-hot/70 pl-4 text-[15px] leading-relaxed">
          <div className="mb-1 text-[13px] text-mute">Mochi says</div>
          <div className="prose-t" dangerouslySetInnerHTML={{ __html: mdToHtml(streamed || st.text) }} /></div>}
        {st.phase === 'error' && <p role="alert" className="rise mt-4 max-w-[720px] text-[14px] text-bad">{st.text}</p>}
      </div>
    </div>
  );
}
