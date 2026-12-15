'use client';
import { DRILLS, LESSONS } from '@/lib/content';
import { item, passed, setState, useAppState } from '@/lib/store';
import { go } from '../Rail';
import { Btn } from '../ui';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { course } from '@/lib/course';
import { play } from '@/lib/sfx';
import { useLive, type Mood } from '@/lib/teacher';
import { afterProgress } from '@/lib/progress';

const Scene = dynamic(() => import('../teacher/TeacherScene'), { ssr: false, loading: () => <div className="h-full w-full" /> });

function greeting(pct: number, pets: number) {
  const h = new Date().getHours();
  const hi = h < 5 ? 'Up late?' : h < 12 ? 'Morning.' : h < 18 ? 'Hey there.' : 'Evening.';
  if (pct === 0) return `${hi} I'm Mochi. I'll sit next to your code and help you get your hands back. Hover around, or pet me.`;
  if (pct < 40) return `${hi} You're ${pct}% in. Let's keep the streak going.`;
  if (pct < 90) return `${hi} ${pct}% done. The hard part is behind you.`;
  return `${hi} ${pct}%. You're ready. ${pets > 20 ? 'Also, thanks for all the pets.' : ''}`;
}

const PLAN = [
  ['Day 1', 'Python refresh, all ten drills. Then lessons 1 and 2.'],
  ['Day 2', 'Lessons 3 to 6. Sliding window is the big one.'],
  ['Day 3', 'Lessons 7 and 8, plus four problems from the LeetCode list.'],
  ['Day 4', 'Lessons 9 and 10, then the interview kit.'],
  ['Day 5', 'The official practice test if your company offers one, then a full mock here.'],
  ['Day 6', 'Redo what you missed, review your pattern cards, and rest before the real thing.'],
];

export default function Home() {
  const s = useAppState();
  const live = useLive();
  const drills = DRILLS.filter((d: { id: string }) => passed(item(s, 'd_' + d.id))).length;
  const next = LESSONS.find((l: { id: string }) => !passed(item(s, l.id))) || LESSONS[0];
  const c = course(s);
  const [say, setSay] = useState<{ text: string; mood: Mood } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPet = useRef(0);
  const react = (text: string, mood: Mood, ms = 0) => {
    if (timer.current) clearTimeout(timer.current);
    setSay({ text, mood }); if (ms) timer.current = setTimeout(() => setSay(null), ms);
  };
  const calm = () => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setSay(null), 900); };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const hover = (text: string, mood: Mood) => ({ onPointerEnter: () => react(text, mood), onPointerLeave: calm });
  const mood: Mood = live.asleep ? 'sleep' : say?.mood ?? 'idle';
  const bubble = live.asleep ? 'Zzz… (move the mouse to wake me)' : say?.text ?? greeting(c.pct, s.pets);
  const onPet = () => {
    setState((x) => { x.pets += 1; }); afterProgress(0, 'pet');
    const now = Date.now(); if (now - lastPet.current < 1500) return; lastPet.current = now;
    const lines = ['Again.', 'That is the spot.', 'Okay, okay. Now go code.', 'You are stalling. I can tell.', 'Ten more pets and one drill. Deal?'];
    react(lines[Math.floor(Math.random() * lines.length)], 'happy', 2600); play('purr');
  };

  return (
    <div className="pb-24">
      <div className="grid grid-cols-[minmax(0,1fr)_400px] items-center gap-6">
        <div>
          <div className="mb-4 text-[12px] uppercase tracking-[0.18em] text-mute">Online assessment training</div>
          <h1 className="max-w-[760px] font-display text-[60px] font-extrabold leading-[0.98] tracking-[-0.025em]"
            {...hover('That line took me three tries to write.', 'laugh')}>Rebuild the muscle.<br /><span className="text-accent">One pattern</span> at a time.</h1>
          <p className="mt-6 max-w-[580px] text-[17.5px] leading-relaxed text-text/80">Ten patterns that coding assessments at companies like Amazon lean on, taught in the order that makes them click. Every problem is graded the way the real test grades you: visible samples, hidden tests, and a large input that fails slow code.</p>
          <div className="mt-9 flex gap-3">
            <span {...hover(drills < 10 ? 'Yes. Warm hands first.' : `Lesson ${next.n}. I already like it.`, 'celebrate')}>
              {drills < 10 ? <Btn tone="primary" onClick={() => go('drills')}>{drills ? 'Continue the Python refresh' : 'Start with the Python refresh'}</Btn>
                : <Btn tone="primary" onClick={() => go(next.id)}>Continue · Lesson {next.n}</Btn>}
            </span>
            <span {...hover(drills < 10 ? 'Skipping the warm-up? Bold. I respect it. A bit.' : 'Pick any. They all build on each other.', drills < 10 ? 'nervous' : 'encourage')}>
              <Btn onClick={() => go(next.id)}>{drills < 10 ? 'Skip to the lessons' : 'All lessons'}</Btn>
            </span>
          </div>
          <button onClick={() => go('progress')} {...hover(c.pct ? `${c.pct}%. I keep count so you don't have to.` : 'Zero percent. The best number to start from.', 'encourage')}
            className="mt-8 flex items-center gap-3 text-[13.5px] text-mute hover:text-text cursor-pointer">
            <span className="h-[4px] w-40 overflow-hidden rounded-full bg-line"><span className="block h-full bg-accent transition-all duration-700" style={{ width: `${c.pct}%` }} /></span>
            {c.pct}% complete · see progress
          </button>
        </div>
        <div className="relative h-[440px]">
          <div className="pointer-events-none absolute inset-x-6 bottom-8 h-24 rounded-[50%] bg-accent/10 blur-2xl" />
          <div key={bubble} className="absolute left-1/2 top-0 z-10 w-[300px] -translate-x-1/2 animate-[bubble_.35s_ease-out] rounded-2xl border border-line bg-panel/95 px-4 py-3 text-[14px] leading-relaxed text-text shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)]">
            {bubble}
            <span className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-line bg-panel" />
          </div>
          <Scene mood={mood} onPet={onPet} level={c.pct >= 100 ? 10 : Math.max(1, Math.ceil(c.pct / 10))} className="absolute inset-x-0 bottom-0 top-16" />
        </div>
      </div>

      <div className="mt-20 grid max-w-[900px] grid-cols-3 gap-px overflow-hidden rounded-2xl border border-line bg-line">
        {[['Write it in any language', 'Pseudocode, English, Hebrew or Arabic. Mochi judges the idea first, then helps you turn it into Python.'],
          ['Watch it typed out', 'Stuck for real? Mochi types the solution into your editor, a few lines at a time, explaining each step.'],
          ['See your code think', 'Step through your own code line by line and watch every variable change.']].map(([t, d]) => (
          <div key={t} className="bg-panel p-6 transition hover:bg-raise" {...hover(t === 'Write it in any language' ? 'Arabic, Hebrew, pseudocode, emojis. Fine, not emojis.' : t === 'Watch it typed out' ? 'I type. You watch. Then you type it again from memory.' : 'Like an X-ray for your loops.', 'pointing')}><div className="mb-2 font-medium">{t}</div><p className="text-[14px] leading-relaxed text-mute">{d}</p></div>))}
      </div>

      <h2 className="mb-5 mt-20 font-display text-[24px] font-bold">A six-day path</h2>
      <div className="max-w-[760px] divide-y divide-line border-y border-line">
        {PLAN.map(([d, t]) => <div key={d} className="flex gap-8 py-4 text-[15px]"><span className="w-16 shrink-0 font-mono text-mute">{d}</span><span>{t}</span></div>)}
      </div>
      <h2 className="mb-3 mt-20 font-display text-[24px] font-bold">About you <span className="font-sans text-[14px] font-normal text-mute">· optional</span></h2>
      <p className="mb-3 max-w-[640px] text-[14.5px] text-mute">A few lines so Mochi can teach you, not a generic student: your name, pronouns, what you've built, what feels rusty. It stays in this browser.</p>
      <textarea onFocus={() => react('Taking notes. Tell me what feels rusty.', 'thinking')} onBlur={calm} value={s.profile} onChange={(e) => setState((x) => { x.profile = e.target.value; })} rows={4} placeholder="e.g. I'm Dana (she/her). I build web apps in TypeScript, but I haven't written algorithms by hand in a while."
        className="w-full max-w-[760px] rounded-2xl border border-line bg-[#0e0e0f] px-5 py-4 text-[15px] leading-relaxed outline-none placeholder:text-faint focus:border-[#3a3a3d]" />
      <p className="mt-10 max-w-[640px] text-[13.5px] leading-relaxed text-mute">A note on honesty: the real assessment questions are confidential and change over time, so nobody can promise the exact ones. These problems are original, built on the patterns the assessment actually uses, in the same style and with the same kind of grading.</p>
    </div>
  );
}
