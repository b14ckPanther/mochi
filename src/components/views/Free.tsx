'use client';
import { useState } from 'react';
import { execCode } from '@/lib/python';
import { setState, useAppState } from '@/lib/store';
import CodeEditor from '../CodeEditor';
import { ask } from '@/lib/teacher';
import { Btn, H1, Kicker } from '../ui';
import { confirmUI } from '../Confirm';

export default function Free() {
  const s = useAppState(); const f = s.free;
  const [busy, setBusy] = useState(false);
  const set = (k: 'problem' | 'approach' | 'code' | 'out', v: string) => setState((x) => { x.free[k] = v; });
  const area = 'field field-mono';
  return (
    <div className="pb-32">
      <Kicker>Bring your own problem</Kicker>
      <H1>Free practice</H1>
      <h3 className="mb-3 mt-10 text-[15px] font-medium">The problem</h3>
      <textarea className={area} rows={6} value={f.problem} onChange={(e) => set('problem', e.target.value)} placeholder="Paste the problem text here" />
      <h3 className="mb-3 mt-8 text-[15px] font-medium">Your approach <span className="font-normal text-mute">· any language</span></h3>
      <textarea className={area} rows={4} value={f.approach} onChange={(e) => set('approach', e.target.value)} />
      <h3 className="mb-3 mt-8 text-[15px] font-medium">Code</h3>
      <CodeEditor value={f.code} onChange={(v) => set('code', v)} height={340}
        onExplain={(sel) => ask('free', `Explain what this part of my code does and how it works, line by line.\n\`\`\`python\n${sel}\n\`\`\``, `Explain this part:\n${sel.slice(0, 140)}`)} />
      <div className="mt-4 flex gap-2">
        <Btn tone="primary" disabled={busy} onClick={async () => { setBusy(true); set('out', await execCode(f.code)); setBusy(false); }}>{busy ? 'Running…' : 'Run'}</Btn>
        <Btn tone="ghost" onClick={async () => { if (await confirmUI('Clear this page?', 'Clear')) setState((x) => { x.free = { problem: '', approach: '', code: '', out: '' }; x.chats.free = []; }); }}>Clear</Btn>
      </div>
      {f.out && <pre className="rise sheet mt-5 whitespace-pre-wrap px-6 py-5 font-mono text-[14.5px] leading-relaxed">{f.out}</pre>}
    </div>
  );
}
