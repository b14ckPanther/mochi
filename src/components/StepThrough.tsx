'use client';
import { useEffect, useState, type RefObject } from 'react';
import type { Trace } from '@/lib/python';
import type { EditorHandle } from './CodeEditor';

export default function StepThrough({ tr, code, call, editor, onAsk, onClose }: { tr: Trace; code: string; call: string; editor: RefObject<EditorHandle | null>; onAsk: (msg: string, show: string) => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [play, setPlay] = useState(false);
  const lines = code.split('\n');
  const s = tr.steps[i]; const p = tr.steps[i - 1];
  useEffect(() => { editor.current?.highlight(s?.line ?? null); }, [s, editor]);
  useEffect(() => () => editor.current?.highlight(null), [editor]);
  useEffect(() => { if (!play) return; const t = setInterval(() => setI((k) => { if (k >= tr.steps.length - 1) { setPlay(false); return k; } return k + 1; }), 1100); return () => clearInterval(t); }, [play, tr.steps.length]);
  if (!s) return <div className="mt-3 rounded-2xl border border-line bg-panel p-4 text-[14px] text-mute">{tr.err || 'Nothing to show.'} <button className="ml-2 text-text underline cursor-pointer" onClick={onClose}>Close</button></div>;
  const changed = Object.keys(s.vars).filter((k) => !p || p.vars[k] !== s.vars[k]);
  const ln = (lines[s.line - 1] || '').trim();
  return (
    <div className="rise mt-3 rounded-2xl border border-line bg-panel p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[13px] text-mute">Running <code className="font-mono text-text">{call}</code> line by line</div>
        <div className="flex gap-1.5">
          <button className="rounded-lg border border-line bg-raise px-2.5 py-1 text-[12.5px] cursor-pointer" onClick={() => { const st = tr.steps[i]; onAsk(`I'm stepping through my code with input ${call}. Step ${i + 1} of ${tr.steps.length}: line ${st.line} (\`${ln}\`), variables: ${JSON.stringify(st.vars)}. Help me understand what's happening here and whether it's what I want.`, `Explain step ${i + 1} (line ${st.line})`); }}>Ask Mochi about this step</button>
          <button className="rounded-lg border border-line bg-raise px-2.5 py-1 text-[12.5px] cursor-pointer" onClick={onClose}>Close</button>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_1fr] gap-5">
        <div className="text-[15px] leading-relaxed">
          {s.ev === 'return'
            ? <p><span className="text-mute">Line {s.line} returns</span> <code className="font-mono text-accent">{s.ret}</code>{i === tr.steps.length - 1 ? '. That is the final answer.' : '.'}</p>
            : <p><span className="text-mute">About to run line {s.line}</span><br /><code className="font-mono text-text">{ln}</code></p>}
          {p && changed.length > 0 && s.ev !== 'return' && <p className="mt-2 text-[14px] text-mute">Since the last step: {changed.map((k, j) => <span key={k}>{j ? ', ' : ''}<code className="font-mono text-good">{k}</code> {p.vars[k] === undefined ? 'was created as' : 'became'} <code className="font-mono text-text">{s.vars[k]}</code></span>)}.</p>}
        </div>
        <table className="w-full font-mono text-[13.5px]"><tbody>
          {Object.entries(s.vars).map(([k, v]) => <tr key={k} className={`border-b border-line transition-colors ${changed.includes(k) ? 'bg-good/10' : ''}`}><td className={`py-1.5 pr-3 ${changed.includes(k) ? 'text-good' : 'text-mute'}`}>{k}</td><td className="py-1.5 break-all">{v}</td></tr>)}
        </tbody></table>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button className="rounded-lg border border-line bg-raise px-3 py-1.5 text-[13px] disabled:opacity-40 cursor-pointer" disabled={i === 0} onClick={() => { setPlay(false); setI(i - 1); }}>Back</button>
        <button className="rounded-lg bg-accent px-3 py-1.5 text-[13px] font-medium text-[#1a0d08] cursor-pointer" onClick={() => setPlay((x) => !x)}>{play ? 'Pause' : 'Play'}</button>
        <button className="rounded-lg border border-line bg-raise px-3 py-1.5 text-[13px] disabled:opacity-40 cursor-pointer" disabled={i >= tr.steps.length - 1} onClick={() => { setPlay(false); setI(i + 1); }}>Next</button>
        <input type="range" min={0} max={tr.steps.length - 1} value={i} onChange={(e) => { setPlay(false); setI(+e.target.value); }} className="flex-1 accent-[#d97757]" />
        <span className="text-[12.5px] text-mute">{i + 1} / {tr.steps.length}</span>
      </div>
      {tr.err && <p className="mt-2 text-[13px] text-accent">{tr.err}</p>}
    </div>
  );
}
