'use client';
import { DRILLS, LESSONS } from '@/lib/content';
import { item, passed, setState, useAppState } from '@/lib/store';
import { go } from '../Rail';
import { Btn } from '../ui';
import dynamic from 'next/dynamic';
import MochiGlow from '@/components/teacher/MochiGlow';
import { useEffect, useRef, useState } from 'react';
import { course } from '@/lib/course';
import { play } from '@/lib/sfx';
import { useLive, type Mood } from '@/lib/teacher';
import { afterProgress } from '@/lib/progress';

const Scene = dynamic(() => import('../teacher/TeacherScene'), { ssr: false, loading: () => <MochiGlow /> });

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
    <div className="pb-16">
      <section className="relative">
        <div className="relative h-[clamp(320px,44vh,420px)]">
          <div className="pointer-events-none absolute bottom-0 right-0 h-full w-[min(620px,80%)] bg-[radial-gradient(45%_50%_at_60%_62%,rgb(255_150_80/0.13),transparent_72%)]" />
          <div key={bubble} className="speech speech-to-right absolute bottom-[40%] left-0 z-10 w-[min(300px,44%)] origin-bottom-right animate-[home-say_.45s_var(--ease-glow)] @max-[560px]:bottom-auto @max-[560px]:top-0 @max-[560px]:w-[min(320px,100%)]">
            {bubble}
          </div>
          <div className="absolute inset-y-0 right-0 w-[min(460px,60%)] @max-[560px]:top-16 @max-[560px]:w-[80%]"><Scene mood={mood} onPet={onPet} level={c.pct >= 100 ? 10 : Math.max(1, Math.ceil(c.pct / 10))} /></div>
        </div>
        <h1 className="t-hero relative -mt-6" {...hover('That line took me three tries to write.', 'laugh')}>Rebuild the muscle.<br />One pattern at a time.</h1>
        <p className="t-lead mt-7 max-w-[600px]">Ten patterns that coding assessments at companies like Amazon lean on, taught in the order that makes them click. Every problem is graded the way the real test grades you: visible samples, hidden tests, and a large input that fails slow code.</p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <span {...hover(drills < 10 ? 'Yes. Warm hands first.' : `Lesson ${next.n}. I already like it.`, 'celebrate')}>
            {drills < 10 ? <Btn tone="primary" onClick={() => go('drills')}>{drills ? 'Continue the Python refresh' : 'Start with the Python refresh'}</Btn>
              : <Btn tone="primary" onClick={() => go(next.id)}>Continue · Lesson {next.n}</Btn>}
          </span>
          <span {...hover(drills < 10 ? 'Skipping the warm-up? Bold. I respect it. A bit.' : 'Pick any. They all build on each other.', drills < 10 ? 'nervous' : 'encourage')}>
            <Btn onClick={() => go(next.id)}>{drills < 10 ? 'Skip to the lessons' : 'All lessons'}</Btn>
          </span>
        </div>
        <button onClick={() => go('progress')} {...hover(c.pct ? `${c.pct}%. I keep count so you don't have to.` : 'Zero percent. The best number to start from.', 'encourage')}
          className="group mt-9 flex items-center gap-4 rounded-full text-[14px] text-mute transition hover:text-text cursor-pointer">
          <span className="meter w-44"><i style={{ width: `${Math.max(c.pct, 1.5)}%` }} /></span>
          <span><span className="t-num text-text">{c.pct}%</span> complete · see progress</span>
        </button>
      </section>

      <section className="mt-28 grid gap-x-10 gap-y-10 @min-[640px]:grid-cols-3">
        {[['Write it in any language', 'Pseudocode, English, Hebrew or Arabic. Mochi judges the idea first, then helps you turn it into Python or JavaScript.'],
          ['Watch it typed out', 'Stuck for real? Mochi types the solution into your editor, a few lines at a time, explaining each step.'],
          ['See your code think', 'Step through your own code line by line and watch every variable change.']].map(([t, d], i) => (
          <div key={t} className="group relative border-t border-line pt-6" {...hover(t === 'Write it in any language' ? 'Arabic, Hebrew, pseudocode, emojis. Fine, not emojis.' : t === 'Watch it typed out' ? 'I type. You watch. Then you type it again from memory.' : 'Like an X-ray for your loops.', 'pointing')}>
            <span className="absolute -top-px left-0 h-px w-0 bg-gradient-to-r from-hot to-transparent shadow-[0_0_10px_rgb(255_140_70/0.8)] transition-[width] duration-700 ease-glow group-hover:w-full" />
            <div className="t-num text-[13px] text-faint transition-colors group-hover:text-hot">0{i + 1}</div>
            <div className="mt-3 font-display text-[22px] font-extrabold leading-[1.08] tracking-[-0.02em]">{t}</div>
            <p className="mt-3 text-[14.5px] leading-relaxed text-mute">{d}</p>
          </div>))}
      </section>

      <h2 className="t-section mb-6 mt-28">A six-day path</h2>
      <div className="rows max-w-[780px]">
        {PLAN.map(([d, t]) => <div key={d} className="grid grid-cols-[84px_1fr] items-baseline gap-6 py-[18px]"><span className="t-num text-[13.5px] text-mute">{d}</span><span className="text-[16px] leading-relaxed text-soft">{t}</span></div>)}
      </div>

      <h2 className="t-section mb-3 mt-28">About you <span className="font-sans text-[15px] font-normal tracking-normal text-mute">· optional</span></h2>
      <p className="mb-5 max-w-[620px] text-[15px] leading-relaxed text-mute">A few lines so Mochi can teach you, not a generic student: your name, pronouns, what you've built, what feels rusty. It stays in this browser.</p>
      <textarea onFocus={() => react('Taking notes. Tell me what feels rusty.', 'thinking')} onBlur={calm} value={s.profile} onChange={(e) => setState((x) => { x.profile = e.target.value; })} rows={4} placeholder="e.g. I'm Dana (she/her). I build web apps in TypeScript, but I haven't written algorithms by hand in a while."
        className="field max-w-[780px] px-5 py-4" />
      <p className="mt-12 max-w-[620px] text-[13.5px] leading-relaxed text-mute">A note on honesty: the real assessment questions are confidential and change over time, so nobody can promise the exact ones. These problems are original, built on the patterns the assessment actually uses, in the same style and with the same kind of grading.</p>
    </div>
  );
}
