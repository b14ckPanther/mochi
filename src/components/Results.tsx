'use client';
import { LIMIT_MS, score, type RunResult } from '@/lib/python';

export default function Results({ r }: { r: RunResult | null }) {
  if (!r) return null;
  if ('timeout' in r) return <Note title="Time limit exceeded">Your code ran too long, the way the OA stops a slow solution. Usually an O(n²) loop on the big test, or a loop that never ends. What could you avoid recomputing?</Note>;
  if ('error' in r) return <Note title="Your code didn't run"><pre className="mt-2 whitespace-pre-wrap font-mono text-[13.5px] text-bad">{r.error}</pre></Note>;
  const { pass, total } = score(r);
  const all = pass === total;
  return (
    <div data-all={all} className={`results rise mt-6 ${all ? 'sheet-lit' : 'sheet'}`}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-6 pb-5 pt-6">
        <div>
          <div className="score">{pass}<span className="score-of"> / {total}</span></div>
          <div className={`mt-3 text-[14px] ${all ? 'text-soft' : 'text-mute'}`}>{all ? 'All tests pass' : 'tests passed'}</div>
        </div>
        <div className="flex max-w-full flex-wrap gap-[7px] pb-1" aria-hidden="true">
          {r.map((t, i) => <span key={t.i + (t.sample ? 's' : 'h')} style={{ '--i': i } as React.CSSProperties} className={`tdot ${t.ok && t.ms > LIMIT_MS ? 'tdot-slow' : t.ok ? 'tdot-pass' : 'tdot-fail'}`} />)}
        </div>
      </div>
      {all ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-6 gap-y-2 border-t border-line px-6 py-4 text-[13px] text-mute">
          {r.map((t) => <span key={t.i} className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-good" />{t.sample ? `Sample ${t.i + 1}` : `Hidden ${t.i + 1}${t.big ? ' · large' : ''}`}<span className="t-num ml-auto text-faint">{t.ms} ms</span></span>)}
        </div>
      ) : <div className="rows !border-b-0">
        {r.map((t) => {
          const slow = t.ok && t.ms > LIMIT_MS;
          const label = t.sample ? `Sample ${t.i + 1}` : `Hidden ${t.i + 1}${t.big ? ' · large' : ''}`;
          return (
            <div key={t.i} className="flex gap-4 px-6 py-3 text-[14px] max-lg:flex-wrap max-lg:gap-x-3 max-lg:gap-y-0 max-lg:px-5">
              <span className={`w-20 shrink-0 font-medium max-lg:w-auto ${slow ? 'text-hot' : t.ok ? 'text-good' : 'text-bad'}`}>{slow ? 'Too slow' : t.ok ? 'Pass' : t.err ? 'Error' : 'Wrong'}</span>
              {/* on phones the label sits on the line with the sample, and the details get the full width */}
              <div className="min-w-0 flex-1 max-lg:contents">
                <span className="text-mute">{label} · <span className="t-num">{t.ms} ms</span></span>
                {!t.ok && (t.sample || !t.big) && <pre className="mt-2 whitespace-pre-wrap break-all rounded-xl max-lg:w-full bg-well px-3.5 py-2.5 font-mono text-[13px] leading-relaxed text-soft">{`input     ${t.input}\nexpected  ${t.exp}\nyou gave  ${t.got}${t.err ? '\n' + t.err : ''}`}</pre>}
                {!t.ok && !t.sample && t.big && <pre className="mt-2 whitespace-pre-wrap rounded-xl max-lg:w-full bg-well px-3.5 py-2.5 font-mono text-[13px] text-soft">{t.err || 'Wrong answer on a large input. Check edge cases.'}</pre>}
                {slow && <p className="mt-1 text-[13px] text-mute max-lg:w-full">Correct, but over {LIMIT_MS} ms. In the real OA this would fail.</p>}
              </div>
            </div>
          );
        })}
      </div>}
    </div>
  );
}
function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rise mt-6 rounded-[22px] bg-bad/[0.05] px-6 py-5 text-[14.5px] leading-relaxed text-soft shadow-[inset_0_0_0_1px_rgb(224_138_122/0.3)]"><p className="mb-1 font-display text-[20px] font-extrabold tracking-[-0.015em] text-text">{title}</p>{children}</div>;
}
