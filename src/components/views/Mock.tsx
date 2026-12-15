'use client';
import { useEffect, useState } from 'react';
import { LESSONS } from '@/lib/content';
import { grade, score, type RunResult } from '@/lib/python';
import { setState, useAppState } from '@/lib/store';
import { react } from '@/lib/teacher';
import CodeEditor from '../CodeEditor';
import Results from '../Results';
import { Btn, H1, Html } from '../ui';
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
      <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-mute">Real conditions</div>
      <H1>Mock OA</H1>
      <p className="max-w-[640px] text-[17px] leading-relaxed text-text/85">Two problems, seventy minutes, no hints, no lessons. Close to the pressure of the real test. Do one a day or two before your real assessment. Phone away, one window, no tab switching.</p>
      <div className="mt-8"><Btn tone="primary" onClick={start}>Start a 70-minute mock</Btn></div>
      <h2 className="mb-4 mt-14 font-display text-[22px] font-bold">Past mocks</h2>
      {s.mocks.length ? <div className="max-w-[760px] divide-y divide-line border-y border-line">{s.mocks.map((x, i) => <div key={i} className="flex gap-6 py-3 text-[14.5px]"><span className="w-24 font-mono text-mute">{x.date}</span><span className="flex-1">{x.names}</span><span className="font-mono">{x.score}</span><span className="w-16 text-right text-mute">{x.min} min</span></div>)}</div> : <p className="text-mute">None yet.</p>}
    </div>
  );
  const left = Math.max(0, LIMIT - Math.floor((now - m.t0) / 1000));
  const l: L = LESSONS.find((x: L) => x.id === m.ids[m.cur]);
  if (left === 0) setTimeout(finish, 0);
  return (
    <div className="pb-32">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex gap-2">{m.ids.map((id, i) => <button key={id} onClick={() => { setState((x) => { x.mock!.cur = i; }); setRes(null); }} className={`rounded-lg border px-3 py-1.5 text-[13.5px] cursor-pointer ${i === m.cur ? 'border-accent text-text' : 'border-line text-mute'}`}>Problem {i + 1}{m.res[id] ? ` · ${m.res[id].pass}/${m.res[id].total}` : ''}</button>)}</div>
        <div className={`font-mono text-[28px] ${left < 600 ? 'text-accent' : 'text-text'}`}>{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</div>
      </div>
      <div className="rounded-2xl border border-line bg-panel p-6"><Html html={l.statement} className="text-[15.5px]" /></div>
      <div className="mt-5"><CodeEditor value={m.code[l.id] ?? l.stub} onChange={(v) => setState((x) => { x.mock!.code[l.id] = v; })} height={400} /></div>
      <div className="mt-3 flex gap-2">
        <Btn disabled={busy} onClick={async () => { setBusy(true); setRes(await grade(l, m.code[l.id] ?? l.stub, true)); setBusy(false); }}>Run samples</Btn>
        <Btn tone="primary" disabled={busy} onClick={async () => { setBusy(true); const r = await grade(l, m.code[l.id] ?? l.stub, false); setRes(r); setBusy(false); const sc = score(r); setState((x) => { x.mock!.res[l.id] = sc; }); }}>Submit</Btn>
        <Btn tone="ghost" onClick={async () => { if (await confirmUI('Finish the mock now?', 'Finish', 'Keep going')) finish(); }}>Finish</Btn>
      </div>
      <Results r={res} />
    </div>
  );
}
