'use client';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { holdMood, react, registerBoard, type WalkStep } from '@/lib/teacher';
import type { EditorHandle } from './CodeEditor';
import { mdToHtml } from './ui';

const SPEED = { slow: 70, normal: 34, fast: 12 } as const;

/** Mochi types code into the editor step by step. Registers itself as the active board. */
export function useBoard(editor: RefObject<EditorHandle | null>) {
  const [steps, setSteps] = useState<WalkStep[] | null>(null);
  const [title, setTitle] = useState('');
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [typing, setTyping] = useState(false);
  const [speed, setSpeed] = useState<keyof typeof SPEED>('normal');
  const run = useRef(0);

  const prefixOf = (st: WalkStep[], k: number) => st.slice(0, k).map((x) => x.code).join('');

  const show = useCallback(async (st: WalkStep[], k: number, animate: boolean) => {
    const id = ++run.current; setI(k);
    const e = editor.current; if (!e) return;
    if (!animate || !st[k].code) { e.showDemo(prefixOf(st, k + 1)); setTyping(false); return; }
    setTyping(true); holdMood('pointing');
    await e.typeDemo(prefixOf(st, k), st[k].code, SPEED[speed]);
    if (id === run.current) { setTyping(false); holdMood('talking'); }
  }, [editor, speed]);

  const open = useCallback((st: WalkStep[], t: string) => { setSteps(st); setTitle(t); setPlaying(true); show(st, 0, true); }, [show]);

  useEffect(() => { registerBoard(open); return () => registerBoard(null); }, [open]);

  useEffect(() => {
    if (!steps || typing || !playing) return;
    if (i >= steps.length - 1) { react('happy', 3000); setPlaying(false); return; }
    const words = (steps[i].say || '').split(/\s+/).length;
    const t = setTimeout(() => show(steps, i + 1, true), Math.min(8000, 1300 + words * 220));
    return () => clearTimeout(t);
  }, [steps, i, typing, playing, show]);

  const close = () => { run.current++; editor.current?.exitDemo(); setSteps(null); react('encourage', 3000); };

  const ui = steps ? (
    <div className="rise sheet-lit mb-4 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-[13px] text-mute"><span className="glow-dot" /><span className="font-medium text-text">{title}</span><span className="t-num">step {i + 1} of {steps.length}</span></div>
        <div className="flex items-center gap-1.5">
          <select value={speed} onChange={(e) => setSpeed(e.target.value as keyof typeof SPEED)} aria-label="Typing speed" className="select">
            <option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option>
          </select>
          <button className="btn btn-xs" disabled={i === 0} onClick={() => { setPlaying(false); show(steps, i - 1, false); }}>Back</button>
          <button className="btn btn-xs" onClick={() => { if (typing) editor.current?.stopDemo(); else setPlaying((p) => !p); }}>{typing ? 'Skip typing' : playing ? 'Pause' : 'Play'}</button>
          <button className="btn btn-xs" disabled={i >= steps.length - 1 || typing} onClick={() => { setPlaying(false); show(steps, i + 1, true); }}>Next</button>
          <button className="btn btn-primary btn-xs" onClick={close}>Back to my code</button>
        </div>
      </div>
      <div key={i} className="rise prose-t text-[15px] leading-relaxed" dangerouslySetInnerHTML={{ __html: mdToHtml(steps[i].say || '…') }} />
    </div>
  ) : null;
  return { ui, open, active: !!steps };
}
