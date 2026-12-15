'use client';
import { useEffect, useState } from 'react';
import { LESSONS } from '@/lib/content';
import { grade, score, type RunResult } from '@/lib/python';
import { setState, useAppState } from '@/lib/store';
import { react } from '@/lib/teacher';
import CodeEditor from '../CodeEditor';
import { jsStub, LANGS, langInfo, SOON, type Lang } from '@/lib/lang';
import Results from '../Results';
import { Btn, H1, Html, Kicker } from '../ui';
import { confirmUI } from '../Confirm';

type L = (typeof LESSONS)[number];
const LIMIT = 70 * 60;

export default function Mock() {
  const s = useAppState(); const m = s.mock;
  const [now, setNow] = useState(Date.now());
  const [res, setRes] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!m) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [m]);

  function start() {
    // like the real test: one warm-up and one Medium
    const easy = LESSONS.filter((l: L) => l.diff === 'Easy'), med = LESSONS.filter((l: L) => l.diff === 'Medium');
    const pick = (a: L[]) => a[Math.floor(Math.random() * a.length)].id;
    setState((x) => { x.mock = { ids: [pick(easy), pick(med)], t0: Date.now(), code: {}, res: {}, cur: 0 }; });
    react('nervous', 3000);
  }
  function finish() {
    if (!m) return;
    const ls = m.ids.map((id) => LESSONS.find((l: L) => l.id === id));
    const got = ls.reduce((a: number, l: L) => a + (m.res[l.id]?.pass || 0), 0), all = ls.reduce((a: number, l: L) => a + (m.res[l.id]?.total || 12), 0);
    setState((x) => { x.mocks.unshift({ date: new Date().toLocaleDateString(), names: ls.map((l: L) => l.title).join(' + '), score: `${got}/${all}`, min: Math.round((Date.now() - m.t0) / 60000) }); x.mock = null; });
    react(got === all ? 'celebrate' : 'encourage', 6000); setRes(null);
  }

  if (!m) return (
    <div className="pb-32">
      <Kicker>Real conditions</Kicker>
      <H1>Mock OA</H1>
      <p className="t-lead max-w-[640px]">Two problems, seventy minutes, no hints, no lessons. Close to the pressure of the real test. Do one a day or two before your real assessment. Phone away, one window, no tab switching.</p>
      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
        <Btn tone="primary" onClick={start}>Start a 70-minute mock</Btn>
        <dl className="flex gap-8 text-[13.5px] text-mute">{[['2', 'problems'], ['70', 'minutes'], ['0', 'hints']].map(([n, t]) => <div key={t} className="flex items-baseline gap-2"><dt className="font-display text-[26px] font-extrabold leading-none tracking-[-0.03em] text-text">{n}</dt><dd>{t}</dd></div>)}</dl>
      </div>
      <h2 className="t-section mb-5 mt-20">Past mocks</h2>
      {s.mocks.length ? <div className="rows max-w-[780px]">{s.mocks.map((x, i) => <div key={i} className="flex flex-wrap gap-x-6 gap-y-1 py-4 text-[14.5px]"><span className="t-num w-24 text-mute">{x.date}</span><span className="flex-1 text-soft max-lg:order-last max-lg:basis-full">{x.names}</span><span className="t-num text-text max-lg:ml-auto">{x.score}</span><span className="w-16 text-right text-mute">{x.min} min</span></div>)}</div> : <p className="text-[15px] text-mute">None yet.</p>}
    </div>
  );
  const left = Math.max(0, LIMIT - Math.floor((now - m.t0) / 1000));
  const l: L = LESSONS.find((x: L) => x.id === m.ids[m.cur]);
  const lang: Lang = s.lang ?? 'python';
  const key = lang === 'javascript' ? `${l.id}:js` : l.id;
  const stub = lang === 'javascript' ? jsStub(l.stub) : l.stub;
  if (left === 0) setTimeout(finish, 0);
  return (
    <div className="pb-32">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" className="segmented">{m.ids.map((id, i) => <button key={id} role="tab" aria-selected={i === m.cur} onClick={() => { setState((x) => { x.mock!.cur = i; }); setRes(null); }}>Problem {i + 1}{m.res[id] ? <span className="t-num text-mute"> · {m.res[id].pass}/{m.res[id].total}</span> : ''}</button>)}</div>
        <div className={`font-display text-[52px] font-extrabold leading-none tracking-[-0.04em] tabular-nums ${left < 600 ? 'lit' : 'text-text'}`}>{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</div>
      </div>
      <div className="sheet-lit p-7 max-sm:p-5"><Html html={l.statement} className="text-[15.5px]" /></div>
      <div className="mt-6 mb-2 flex items-center gap-2 text-[13px] text-mute">
        <select aria-label="Language" value={lang} onChange={(e) => setState((x) => { x.lang = e.target.value as Lang; })} className="cursor-pointer rounded-full border border-line bg-transparent px-2.5 py-0.5 text-[13px] text-soft outline-none transition hover:border-accent hover:text-text focus:border-accent max-lg:text-[16px]">
          {LANGS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          {SOON.map((n) => <option key={n} disabled>{n} (coming soon)</option>)}
        </select>
        <span>Pick the language you’ll use in the real test.</span>
      </div>
      <div><CodeEditor value={m.code[key] ?? stub} language={langInfo(lang).monaco} onChange={(v) => setState((x) => { x.mock!.code[key] = v; })} height={400} /></div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn disabled={busy} onClick={async () => { setBusy(true); setRes(await grade(l, m.code[key] ?? stub, true, lang)); setBusy(false); }}>Run samples</Btn>
        <Btn tone="primary" disabled={busy} onClick={async () => { setBusy(true); const r = await grade(l, m.code[key] ?? stub, false, lang); setRes(r); setBusy(false); const sc = score(r); setState((x) => { x.mock!.res[l.id] = sc; }); }}>Submit</Btn>
        <Btn tone="ghost" onClick={async () => { if (await confirmUI('Finish the mock now?', 'Finish', 'Keep going')) finish(); }}>Finish</Btn>
      </div>
      <Results r={res} />
    </div>
  );
}
