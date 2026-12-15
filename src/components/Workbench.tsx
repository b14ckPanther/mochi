'use client';
import { useEffect, useRef, useState } from 'react';
import CodeEditor, { type EditorHandle } from './CodeEditor';
import Results from './Results';
import StepThrough from './StepThrough';
import { useBoard } from './Board';
import { bootPython, grade, onReady, score, summary, trace, type Gradable, type RunResult, type Trace } from '@/lib/python';
import { item, setState, updItem, useAppState } from '@/lib/store';
import { jsStub, LANGS, langInfo, SOON, type Lang } from '@/lib/lang';
import { ask, react } from '@/lib/teacher';
import { play } from '@/lib/sfx';
import { recordSubmit } from '@/lib/progress';
import { notifyRun, registerBridge } from '@/lib/agent';
import { Btn } from './ui';
import { confirmUI } from './Confirm';

export default function Workbench({ g, stateId, stub: pyStub, title, isLesson = false, timer = true, onAllPass, pickLang = true }: { g: Gradable; stateId: string; stub: string; title: string; isLesson?: boolean; timer?: boolean; onAllPass?: () => void; pickLang?: boolean }) {
  const s = useAppState();
  const it = item(s, stateId);
  // drills practise Python itself, so they stay in Python
  const lang: Lang = pickLang ? s.lang ?? 'python' : 'python';
  const js = lang === 'javascript';
  const L = langInfo(lang);
  const stub = js ? jsStub(pyStub) : pyStub;
  const ed = useRef<EditorHandle>(null);
  const board = useBoard(ed);
  const [res, setRes] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState(false);
  const [tr, setTr] = useState<Trace | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => { bootPython(); return onReady(setReady); }, []);
  useEffect(() => { if (!it.t0) updItem(stateId, (x) => { x.t0 = Date.now(); }); }, [stateId, it.t0]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { setRes(null); setTr(null); }, [stateId, lang]);

  const code = (js ? it.codeJs : it.code) ?? stub;
  const setCode = (v: string) => updItem(stateId, (x) => { if (js) x.codeJs = v; else x.code = v; });
  const sec = it.t0 ? Math.floor((now - it.t0) / 1000) : 0;
  const min = Math.floor(sec / 60);

  async function run(only: boolean, byAgent = false): Promise<string> {
    setRunning(true); setTr(null); react('thinking', 60000);
    const r = await grade(g, ed.current?.getValue() ?? code, only, lang); setRes(r); setRunning(false);
    const sc = score(r);
    if (!only) recordSubmit(stateId, sc.pass === sc.total, title, sc.total, isLesson);
    updItem(stateId, (x) => { x.lastRun = { only, text: summary(r, only), pass: sc.pass, total: sc.total }; if (!only && (!x.best || sc.pass >= x.best.pass)) x.best = sc; });
    if (sc.pass === sc.total) { react(only ? 'happy' : 'celebrate', 5000); if (only) play('pass'); if (!only) onAllPass?.(); }
    else if ('timeout' in r) { react('nervous', 5000); play('slow'); }
    else { react('encourage', 5000); play('fail'); }
    const text = summary(r, only);
    notifyRun(text, only, sc.pass === sc.total, byAgent);
    return text;
  }
  async function stepThrough() {
    setRunning(true); const t = await trace(code, g.id, g.samples[0]); setRunning(false); setTr(t);
    react(t.steps.length ? 'pointing' : 'encourage', 3000);
  }
  const askT = (msg: string, show: string) => ask(s.view, msg, show);
  const runRef = useRef(run); runRef.current = run;
  useEffect(() => { registerBridge({ view: s.view, editor: () => ed.current, run: (o) => runRef.current(o, true) }); return () => registerBridge(null); }, [s.view]);

  const soft = timer && min >= 20 && Date.now() > it.snooze;
  return (
    <div>
      {soft && (
        <div className="rise sheet-lit mb-5 flex gap-4 px-5 py-4 text-[14.5px] leading-relaxed">
          <span className="glow-dot mt-2" />
          <div>
            <p className="mb-3">{min >= 30
              ? `You've given this a real ${min} minutes. That's effort, not failure. You're rebuilding a skill you haven't used by hand in a while, so it takes longer at first. The step-by-step walkthrough is open now. Watching it, then writing it yourself tomorrow, is a completely good way to learn.`
              : `${min} minutes in, and that's completely fine. You're refreshing, not racing. In the real OA you'd have around 35–50 minutes per problem, and you'll get faster with every lesson. Want a small nudge, or keep going?`}</p>
            <div className="flex flex-wrap gap-2">
              <Btn size="sm" tone="primary" onClick={() => { updItem(stateId, (x) => { x.snooze = Date.now() + 10 * 60000; }); askT("I'm stuck. Give me a nudge: one question or one small hint, not the answer.", "I'm stuck, nudge me"); }}>Give me a nudge</Btn>
              {min >= 30 && <Btn size="sm" onClick={() => { updItem(stateId, (x) => { x.snooze = Date.now() + 60 * 60000; }); askT('WALKTHROUGH_REQUESTED. Type the solution with me step by step.', 'Type it with me, step by step'); }}>Walk me through it</Btn>}
              <Btn size="sm" tone="ghost" onClick={() => updItem(stateId, (x) => { x.snooze = Date.now() + 10 * 60000; })}>I'll keep going</Btn>
            </div>
          </div>
        </div>
      )}
      {board.ui}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-mute">
        <span className="flex items-center gap-2.5"><span className={`h-1.5 w-1.5 rounded-full ${running ? 'glow-dot !h-1.5 !w-1.5' : ready ? 'bg-good shadow-[0_0_8px_rgb(159_201_154/0.6)]' : 'pulse bg-faint'}`} />{pickLang ? (
          <select aria-label="Language" value={lang} onChange={(e) => setState((x) => { x.lang = e.target.value as Lang; })} className="cursor-pointer rounded-full border border-line bg-transparent px-2.5 py-0.5 text-[13px] text-soft outline-none transition hover:border-accent hover:text-text focus:border-accent max-lg:text-[16px]">
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            {SOON.map((n) => <option key={n} disabled>{n} (coming soon)</option>)}
          </select>
        ) : <span className="text-soft">{L.label}</span>}<span className="max-sm:hidden">· select any part of your code and Mochi will explain it</span></span>
        {timer && <span className="t-num text-[13px]">no rush · <span className="text-soft">{String(min).padStart(2, '0')}:{String(sec % 60).padStart(2, '0')}</span></span>}
      </div>
      <CodeEditor ref={ed} value={code} language={L.monaco} onChange={setCode}
        onExplain={(sel) => askT(`Explain what this part of my code does and how it works, line by line, in simple words. If there's a problem in it, point it out but let me fix it.\n\`\`\`${L.fence}\n${sel}\n\`\`\``, `Explain this part:\n${sel.length > 140 ? sel.slice(0, 140) + '…' : sel}`)} />
      <div className="mt-4 flex flex-wrap items-center gap-2 max-lg:grid max-lg:grid-cols-2">
        <Btn onClick={() => { run(true); }} disabled={running || board.active}>Run samples</Btn>
        <Btn tone="primary" onClick={() => { run(false); }} disabled={running || board.active}>Submit</Btn>
        {!js && <Btn onClick={stepThrough} disabled={running || board.active}>Step through my code</Btn>}
        <Btn tone="ghost" onClick={async () => { if (await confirmUI('Reset to the starting code? Your current code will be lost.', 'Reset')) setCode(stub); }}>Reset</Btn>
        <span className={`ml-auto text-[13px] max-lg:col-span-2 max-lg:ml-0 max-lg:text-center ${running ? 'pulse text-hot' : 'text-mute'}`}>{running ? 'Running…' : ready ? `${js ? 'JavaScript' : 'Python'} ready` : 'Loading the grader…'}</span>
      </div>
      {tr && <StepThrough tr={tr} code={code} call={`${g.id}${g.samples[0]}`} editor={ed} onAsk={askT} onClose={() => setTr(null)} />}
      <Results r={res} />
    </div>
  );
}
