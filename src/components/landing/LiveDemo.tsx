'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { TeacherMood } from '../teacher/sparkBrain';

const Scene = dynamic(() => import('../teacher/TeacherScene'), { ssr: false, loading: () => <div className="h-full w-full" /> });

/** The solution Mochi types in the hero, a few characters at a time. */
const LINES = [
  'def two_sum(nums, target):',
  '    # remember every number we have seen',
  '    seen = {}',
  '    for i, x in enumerate(nums):',
  '        # is the partner already behind us?',
  '        if target - x in seen:',
  '            return [seen[target - x], i]',
  '        seen[x] = i',
];
const LINE_H = 27;
const PAD_X = 22, PAD_Y = 20, GUTTER = 34;

function colour(line: string) {
  const comment = line.indexOf('#');
  const code = comment >= 0 ? line.slice(0, comment) : line;
  const parts = code.split(/(\bdef\b|\bfor\b|\bin\b|\bif\b|\breturn\b|\benumerate\b|\d+)/g);
  return (
    <>
      {parts.map((p, i) => /^(def|for|in|if|return)$/.test(p) ? <span key={i} className="text-[#e39a7c]">{p}</span>
        : p === 'enumerate' ? <span key={i} className="text-[#d9c27a]">{p}</span>
        : <span key={i}>{p}</span>)}
      {comment >= 0 && <span className="italic text-[#6f6a66]">{line.slice(comment)}</span>}
    </>
  );
}

export default function LiveDemo() {
  const [n, setN] = useState(0); // characters typed so far
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<TeacherMood>('talking');
  const pets = useRef(0);
  const total = LINES.reduce((a, l) => a + l.length + 1, 0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(total); setDone(true); setMood('happy'); return; }
    let t: ReturnType<typeof setTimeout>;
    const step = (k: number) => {
      if (k > total) {
        setDone(true); setMood('celebrate');
        t = setTimeout(() => { setMood('happy'); t = setTimeout(() => { setDone(false); setN(0); setMood('talking'); step(0); }, 3800); }, 1600);
        return;
      }
      setN(k);
      // pause at the end of each line, longer after a comment, like someone thinking
      let at = 0, pause = 0;
      for (const l of LINES) { at += l.length + 1; if (k === at) { pause = l.trim().startsWith('#') ? 520 : 240; break; } }
      setMood(pause > 400 ? 'thinking' : 'talking');
      t = setTimeout(() => step(k + 1), 34 + pause + (Math.random() < 0.08 ? 90 : 0));
    };
    t = setTimeout(() => step(0), 900);
    return () => clearTimeout(t);
  }, [total]);

  // where the caret is
  let left = n, row = 0;
  for (; row < LINES.length; row++) { if (left <= LINES[row].length) break; left -= LINES[row].length + 1; }
  row = Math.min(row, LINES.length - 1); const col = Math.min(left, LINES[row].length);

  return (
    <div className="relative">
      <div className="relative overflow-visible rounded-[22px] border border-[#26252a] bg-[#121113] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between border-b border-[#1f1e22] px-5 py-3 text-[13px] text-[#8c857e]">
          <span>Two sum, with Mochi</span>
          <span className={`transition-colors ${done ? 'text-[#9bc49a]' : ''}`}>{done ? '12 of 12 tests pass' : 'writing…'}</span>
        </div>
        <div className="relative overflow-hidden font-mono text-[11.5px] sm:text-[15px]" style={{ padding: `${PAD_Y}px ${PAD_X}px`, height: LINES.length * LINE_H + PAD_Y * 2 }}>
          {LINES.map((l, i) => {
            let start = 0; for (let j = 0; j < i; j++) start += LINES[j].length + 1;
            const shown = l.slice(0, Math.max(0, Math.min(l.length, n - start)));
            return (
              <div key={i} className="flex whitespace-pre text-[#e8e0d8]" style={{ height: LINE_H, lineHeight: `${LINE_H}px` }}>
                <span className="inline-block select-none text-right text-[#4a4649]" style={{ width: GUTTER - 12, marginRight: 12 }}>{shown || i <= row ? i + 1 : ''}</span>
                <span>{colour(shown)}{i === row && !done && <span className="ml-px inline-block h-[18px] w-[2px] translate-y-[3px] animate-pulse bg-[#d97757]" />}</span>
              </div>
            );
          })}
        </div>
      </div>
      {/* Mochi rides the caret */}
      <div aria-hidden={false} className="pointer-events-auto absolute z-10 h-[150px] w-[150px] font-mono text-[11.5px] sm:h-[190px] sm:w-[190px] sm:text-[15px] transition-transform duration-300 ease-out"
        style={{ left: 0, top: 0, transform: `translate(calc(${PAD_X + GUTTER}px + ${col}ch - 18px), ${44 + PAD_Y + (row + 1) * LINE_H - 158}px)` }}>
        <Scene mood={mood} level={3} className="h-full w-full" onPet={() => { pets.current += 1; setMood('happy'); }} />
      </div>
    </div>
  );
}
