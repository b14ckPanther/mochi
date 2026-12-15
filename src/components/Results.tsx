'use client';
import { LIMIT_MS, score, type RunResult } from '@/lib/python';

export default function Results({ r }: { r: RunResult | null }) {
  if (!r) return null;
  if ('timeout' in r) return <Note title="Time limit exceeded">Your code ran too long, the way the OA stops a slow solution. Usually an O(n²) loop on the big test, or a loop that never ends. What could you avoid recomputing?</Note>;
  if ('error' in r) return <Note title="Your code didn't run"><pre className="mt-2 whitespace-pre-wrap font-mono text-[13.5px] text-bad">{r.error}</pre></Note>;
  const { pass, total } = score(r);
  return (
    <div className="rise mt-4 rounded-2xl border border-line bg-panel">
      <div className="flex items-baseline justify-between border-b border-line px-5 py-4">
        <div className="font-display text-[28px] font-bold">{pass} <span className="text-mute">/ {total}</span></div>
        <div className="text-[13px] text-mute">{pass === total ? 'All tests pass' : 'tests passed'}</div>
      </div>
      <div className="divide-y divide-line">
        {r.map((t) => {
          const slow = t.ok && t.ms > LIMIT_MS;
          const label = t.sample ? `Sample ${t.i + 1}` : `Hidden ${t.i + 1}${t.big ? ' · large' : ''}`;
          return (
            <div key={t.i} className="flex gap-4 px-5 py-2.5 text-[14px]">
              <span className={`w-20 shrink-0 font-medium ${slow ? 'text-accent' : t.ok ? 'text-good' : 'text-bad'}`}>{slow ? 'Too slow' : t.ok ? 'Pass' : t.err ? 'Error' : 'Wrong'}</span>
              <div className="min-w-0 flex-1">
                <span className="text-mute">{label} · {t.ms} ms</span>
                {!t.ok && (t.sample || !t.big) && <pre className="mt-1.5 whitespace-pre-wrap break-all font-mono text-[13px] text-mute">{`input     ${t.input}\nexpected  ${t.exp}\nyou gave  ${t.got}${t.err ? '\n' + t.err : ''}`}</pre>}
                {!t.ok && !t.sample && t.big && <pre className="mt-1.5 whitespace-pre-wrap font-mono text-[13px] text-mute">{t.err || 'Wrong answer on a large input. Check edge cases.'}</pre>}
                {slow && <p className="mt-1 text-[13px] text-mute">Correct, but over {LIMIT_MS} ms. In the real OA this would fail.</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rise mt-4 rounded-2xl border border-bad/40 bg-[#171110] px-5 py-4 text-[14.5px] leading-relaxed"><p className="mb-1 font-medium">{title}</p>{children}</div>;
}
