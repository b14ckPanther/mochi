'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ask, canSolution, checkConnection, cleanReply, ctxOf, parseWalk, playOnBoard, react, splitBlock, useLive, type Mood } from '@/lib/teacher';
import { item, setState, useAppState } from '@/lib/store';
import { mdToHtml } from './ui';
import { play } from '@/lib/sfx';
import { afterProgress, levelNow } from '@/lib/progress';
import { endSession, learnerDone, learnerShow, learnerStuck, sayToAgent, startSession, useSession } from '@/lib/agent';

import Roamer, { pendingGrab } from './Roamer';
import Drawing from './Drawing';
import { confirmUI } from './Confirm';
const TeacherScene = dynamic(() => import('./teacher/TeacherScene'), { ssr: false, loading: () => <div className="h-full w-full" /> });

type Chip = [string, string];

export default function TeacherPanel() {
  const s = useAppState();
  const live = useLive();
  const view = s.view;
  const ctx = ctxOf(view);
  const chat = s.chats[view] || [];
  const [q, setQ] = useState('');
  const sess = useSession();
  const inSession = !!sess && sess.view === view;
  const [history, setHistory] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const lastPet = useRef(0);
  const pull = useRef<{ x: number; y: number } | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  useEffect(() => { checkConnection(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); } }, [toast]);

  const it = ctx.id ? item(s, ctx.kind === 'drill' ? 'd_' + ctx.id : ctx.id) : null;
  const sol = canSolution(view);

  const chips: Chip[] = useMemo(() => {
    if (ctx.kind === 'drill') return [['nudge', "I'm stuck"], ['review', 'Review my code'], ['why', 'Why did it fail?'], ['syntax', 'Syntax help']];
    if (ctx.kind === 'lesson' || ctx.kind === 'free') {
      const c: Chip[] = [['approach', 'Check my approach'], ['nudge', "I'm stuck"], ['think', 'Show me how to think'], ['review', 'Review my code'], ['why', 'Why did it fail?'], ['cx', 'Check my complexity']];
      if (ctx.kind === 'lesson') c.push(['walk', 'Type it with me'], ['solution', 'Show the solution']);
      return c;
    }
    if (view === 'kit') return [['intro', 'Practise introducing myself'], ['bq', 'Behavioral question'], ['cxq', 'Quiz me on complexity'], ['talk', 'Talk through a problem']];
    return [['plan', 'What should I do today?'], ['cxq', 'Quiz me on complexity'], ['pyq', 'Quiz me on Python costs']];
  }, [ctx.kind, view]);

  function chip(k: string) {
    const approach = ctx.kind === 'free' ? s.free.approach : it?.approach;
    const M: Record<string, [string, string]> = {
      approach: ["Here is my approach. Does the idea work? Is it fast enough? Don't write the code for me.", 'Check my approach'],
      nudge: ["I'm stuck. Give me a nudge: one question or one small hint, not the answer.", "I'm stuck, nudge me"],
      think: ['Show me how an experienced engineer would think about this problem, step by step, without writing the final code.', 'Show me how to think'],
      review: ['Review my current code like an OA grader would, then tell me the single most important thing to fix.', 'Review my code'],
      why: ['Why did my last run fail? Help me find the bug myself.', 'Why did it fail?'],
      cx: ['Check my complexity explanation, the way an interviewer would hear it.', 'Check my complexity'],
      walk: ['WALKTHROUGH_REQUESTED. Type the solution with me step by step.', 'Type it with me, step by step'],
      solution: ['SOLUTION_REQUESTED. Show me the solution and explain it line by line.', 'Show me the solution'],
      intro: ['BEHAVIORAL_PRACTICE. Be my interviewer and ask me "Tell me about yourself." Then wait for my answer and coach me: 60–90 seconds, present, past, why this role, why Amazon.', 'Practise introducing myself'],
      bq: ['BEHAVIORAL_PRACTICE. Pick a Leadership Principle that fits a junior developer and ask me one behavioral question. Then wait for my answer.', 'Ask me a behavioral question'],
      cxq: ['Quiz me on time and space complexity. One short question at a time, with a small code snippet, then wait for my answer.', 'Quiz me on complexity'],
      pyq: ['Quiz me on the cost of Python operations (list, dict, set, deque, heapq, slicing, strings). One question at a time.', 'Quiz me on Python costs'],
      talk: ["Give me a short OA-style problem and let me practise talking through it out loud: clarify, example, brute force, better idea, complexity. Coach me after each step. Don't solve it for me.", 'Talk through a problem'],
      plan: ['Look at my progress and the days left. What should I do today, in what order? Keep it short.', 'What should I do today?'],
    };
    if (k === 'syntax') { setQ('How do I write '); document.getElementById('tq')?.focus(); return; }
    if (k === 'approach' && !(approach || '').trim()) { setToast('Write your approach first. Any language is fine.'); react('thinking', 2500); return; }
    if (k === 'cx' && !(it?.explain || '').trim()) { setToast('Write the complexity in the "Say it in the interview" box first.'); return; }
    if ((k === 'walk' || k === 'solution') && !sol) { setToast('Unlocks after 3 hints, one full submit, or 30 minutes of trying.'); react('encourage', 3500); return; }
    if (k === 'solution') { confirmUI('Mochi will solve it live in your editor. Afterwards, you retype it from memory.', 'Solve it with me').then((y) => { if (y) startSession(view, 'solve'); }); return; }
    const [text, show] = M[k]; send(text, show);
  }

  async function send(text: string, show?: string) {
    setQ('');
    if (inSession) { sayToAgent(text); return; }
    const wantsSolve = /\b(solve|solution|write (it|the code)|do it for me|show me the code)\b|حل|פתור|פתרון/i.test(text);
    if (wantsSolve && (ctx.kind === 'lesson' || ctx.kind === 'drill')) { startSession(view, 'solve'); return; }
    const reply = await ask(view, text, show);
    if (reply) { const w = parseWalk(reply); if (w.length >= 2) playOnBoard(w, 'Typing it with you'); }
  }

  function onPet() {
    play('purr'); setTimeout(() => play('giggle'), 700);
    setState((x) => { x.pets += 1; }); afterProgress();
    const now = Date.now();
    if (live.connected && !live.busy && now - lastPet.current > 120000) { lastPet.current = now; ask(view, 'PETTED', 'pets Mochi'); }
    else react('laugh', 2500);
  }

  const last = [...chat].reverse().find((m) => m.role === 'assistant');
  const showing = live.busy ? cleanReply(live.stream) : last?.content;
  const isWalk = showing ? parseWalk(showing).length >= 2 || /^\s*STEP:/.test(showing) : false;
  const mood: Mood = live.asleep ? 'sleep' : live.mood;

  useEffect(() => {
    const b = bubble.current; if (!b) return;
    b.querySelectorAll('pre[data-code]').forEach((p) => {
      if (p.nextElementSibling?.classList.contains('wbtn')) return;
      const btn = document.createElement('button'); btn.className = 'wbtn mt-[-6px] mb-3 text-[12.5px] text-accent hover:underline cursor-pointer';
      btn.textContent = 'Watch Mochi type this';
      btn.onclick = () => { if (!playOnBoard(splitBlock(p.textContent || ''), 'Watch me type')) setToast('Open a lesson or drill to use the board.'); };
      p.after(btn);
    });
    b.scrollTop = b.scrollHeight;
  });

  return (
    <aside className="fixed right-0 top-0 z-20 flex h-screen w-[420px] flex-col border-l border-line bg-[#0d0d0e]/95 backdrop-blur-xl">
      <div className="relative h-[330px] shrink-0">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[radial-gradient(60%_60%_at_50%_100%,rgba(217,119,87,.12),transparent)]" />
        {s.view === 'start' ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[13.5px] text-mute">Mochi is on the home page with you.</div>
        ) : s.roam ? (
          <div className="grid h-full place-items-center text-center">
            <div><p className="text-[13.5px] text-mute">Mochi is out, looking at your work. Drop it back here to bring it home.</p>
              <button onClick={() => setState((x) => { x.roam = false; })} className="mt-2 text-[13px] text-accent hover:underline cursor-pointer">Call Mochi back</button></div>
          </div>
        ) : (
          <div className="h-full w-full"
            onPointerDownCapture={(e) => { if (e.button === 0) pull.current = { x: e.clientX, y: e.clientY }; }}
            onPointerMoveCapture={(e) => { const p = pull.current; if (!p) return; if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 26 && e.clientX < window.innerWidth - 300) { pull.current = null; pendingGrab.current = { x: e.clientX, y: e.clientY }; setState((x) => { x.roam = true; }); } }}
            onPointerUpCapture={() => { pull.current = null; }}>
            <TeacherScene mood={mood} onPet={onPet} level={levelNow()} className="h-full w-full" />
          </div>
        )}
        {!s.roam && s.view !== 'start' && <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-[11.5px] text-faint">Pet me, or pull me out onto the page</div>}
        <div className="absolute left-5 top-4 flex items-center gap-2">
          <span className="font-display text-[18px] font-bold tracking-tight">Mochi</span>
          <span className={`h-1.5 w-1.5 rounded-full ${live.connected ? 'bg-good' : live.connected === false ? 'bg-bad' : 'bg-faint'}`} />
          <span className="text-[12px] text-mute">{live.busy ? 'thinking' : live.connected ? 'your teacher' : live.connected === false ? 'not connected' : ''}</span>
        </div>
        <div className="absolute right-4 top-3 flex gap-1">
          <select value={s.model} onChange={(e) => setState((x) => { x.model = e.target.value; })} className="rounded-lg border border-line bg-raise px-2 py-1 text-[12px] text-mute outline-none">
            <option value="claude-opus-5-5">Opus 5.5</option><option value="claude-sonnet-5-5">Sonnet 5.5</option><option value="claude-haiku-5-5">Haiku 5.5</option>
          </select>
          <button onClick={() => setHistory((h) => !h)} className="rounded-lg border border-line bg-raise px-2.5 py-1 text-[12px] text-mute hover:text-text cursor-pointer">{history ? 'Latest' : 'History'}</button>
        </div>
      </div>

      <div ref={bubble} className="min-h-0 flex-1 overflow-y-auto px-5 pb-3">
        {live.connected !== false && (ctx.kind === 'lesson' || ctx.kind === 'drill') && !inSession && !history && (
          <div className="mb-4 grid grid-cols-2 gap-2">
            <button onClick={() => startSession(view, 'guide')} className="rounded-2xl border border-accent/50 bg-[#151110] px-4 py-3 text-left transition hover:border-accent cursor-pointer">
              <div className="text-[14px] font-medium">Guide me step by step</div><div className="mt-0.5 text-[12px] leading-snug text-mute">Mochi plans it in your editor. You write the code.</div></button>
            <button onClick={async () => { if (ctx.kind === 'lesson' && !sol && !(await confirmUI('Mochi will solve it live in your editor. You learn more if you try first.', 'Solve it with me', 'Let me try first'))) return; startSession(view, 'solve'); }} className="rounded-2xl border border-line bg-panel px-4 py-3 text-left transition hover:border-[#3a3a3d] cursor-pointer">
              <div className="text-[14px] font-medium">Solve it with me</div><div className="mt-0.5 text-[12px] leading-snug text-mute">Watch Mochi solve it live, with comments.</div></button>
          </div>
        )}
        {inSession && sess ? (
          <div className="space-y-3 pb-2">
            <div className="flex items-center justify-between text-[12px] text-mute"><span><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" />Live session · {sess.mode === 'guide' ? 'guiding you' : 'solving with you'}</span>
              <button onClick={endSession} className="rounded-md border border-line px-2 py-0.5 hover:text-text cursor-pointer">End session</button></div>
            {(() => { let k = -1; sess.feed.forEach((f, i) => { if (f.kind === 'draw') k = i; }); const d = k >= 0 ? sess.feed[k] : null;
              return d && d.kind === 'draw' ? <div className="sticky top-0 z-10 -mx-1 bg-[#0d0d0e]/95 px-1 pb-2 pt-1 backdrop-blur [&_figure]:max-h-[300px] [&_.mochi-drawing]:max-h-[256px] [&_.mochi-drawing]:overflow-auto"><Drawing key={'pin' + k} code={d.code} title={d.title} /></div> : null; })()}
            {sess.feed.map((f, i) => f.kind === 'say' ? <div key={i} className="rise prose-t rounded-2xl rounded-tl-md border border-line bg-panel px-4 py-3 text-[14.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: mdToHtml(f.text) }} />
              : f.kind === 'draw' ? <div key={i} className="rise flex items-center gap-2 pl-1 font-mono text-[12.5px] text-mute"><span className="h-1 w-1 rounded-full bg-accent" />Drew: {f.title || 'a diagram'} (pinned above)</div>
              : f.kind === 'act' ? <div key={i} className="rise flex items-center gap-2 pl-1 font-mono text-[12.5px] text-mute"><span className="h-1 w-1 rounded-full bg-accent" />{f.text}</div>
              : f.kind === 'me' ? <div key={i} className="rise ml-10 rounded-2xl rounded-br-md bg-raise px-4 py-2 text-[13.5px] text-mute">{f.text}</div>
              : <div key={i} className={`rise rounded-2xl border px-4 py-3 ${i === sess.feed.length - 1 && sess.waiting ? 'border-accent bg-[#1a1311]' : 'border-line bg-panel opacity-60'}`}>
                  <div className="mb-1 text-[11px] uppercase tracking-[0.16em] text-accent">Your turn{f.minutes ? ` · ${f.minutes} min` : ''}</div>
                  <div className="prose-t text-[14.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: mdToHtml(f.task) }} />
                  {i === sess.feed.length - 1 && sess.waiting && <div className="mt-3 flex flex-wrap gap-1.5">
                    <button onClick={learnerDone} className="rounded-lg bg-accent px-3 py-1.5 text-[12.5px] font-medium text-[#1a0d08] cursor-pointer">Done, check it</button>
                    <button onClick={learnerStuck} className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] hover:border-[#3a3a3d] cursor-pointer">I'm stuck</button>
                    <button onClick={learnerShow} className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] hover:border-[#3a3a3d] cursor-pointer">Show me this step</button></div>}
                </div>)}
            {sess.busy && <div className="pulse pl-1 text-[13px] text-mute">Mochi is working…</div>}
            {sess.error && <p className="text-[13px] text-bad">{sess.error}</p>}
          </div>
        ) : live.connected === false ? (
          <div className="rise rounded-2xl border border-line bg-panel p-5 text-[14.5px] leading-relaxed">
            <p className="mb-2 font-medium">Connect me to Claude</p>
            <ol className="ml-4 list-decimal space-y-1 text-mute">
              <li>In the project folder, copy <code className="text-text">.env.local.example</code> to <code className="text-text">.env.local</code></li>
              <li>Paste your Claude API key after <code className="text-text">ANTHROPIC_API_KEY=</code></li>
              <li>Restart <code className="text-text">pnpm dev</code></li>
            </ol>
            <p className="mt-3 text-mute">The key stays on your Mac. It's only used by the local server, never sent to the browser.</p>
          </div>
        ) : history ? (
          <div className="space-y-3 pt-1">
            {chat.length === 0 && <p className="text-[14px] text-mute">Nothing here yet.</p>}
            {chat.map((m, i) => m.role === 'user'
              ? <div key={i} className="ml-10 rounded-2xl rounded-br-md bg-raise px-4 py-2.5 text-[14px] text-mute">{m.show || m.content}</div>
              : <div key={i} className="prose-t text-[14.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: parseWalk(m.content).length >= 2 ? '<p>I typed this one out on the board.</p>' : mdToHtml(m.content) }} />)}
          </div>
        ) : (
          <div key={last ? chat.length : 0} className="rise relative rounded-2xl rounded-tl-md border border-line bg-panel px-5 py-4 text-[15px] leading-relaxed">
            {live.busy && !showing ? <span className="pulse text-mute">Thinking…</span>
              : isWalk ? <div><p className="mb-3">{live.busy ? 'Getting the board ready…' : 'I typed it out on the board, step by step.'}</p>
                  {!live.busy && last && <button className="text-[13.5px] text-accent hover:underline cursor-pointer" onClick={() => playOnBoard(parseWalk(last.content), 'Typing it with you')}>Replay on the board</button>}</div>
              : showing ? <div className="prose-t" dangerouslySetInnerHTML={{ __html: mdToHtml(showing) }} />
              : <Welcome kind={ctx.kind} view={view} />}
            {live.error && <p className="mt-3 text-[13.5px] text-bad">{live.error}</p>}
          </div>
        )}
        {!history && chat.length > 0 && !live.busy && chat[chat.length - 1].role === 'user' && null}
      </div>

      {live.connected !== false && (
        <div className="shrink-0 border-t border-line px-4 pb-4 pt-3">
          <div className={`mb-3 flex flex-wrap gap-1.5 ${inSession ? 'hidden' : ''}`}>
            {chips.map(([k, t]) => (
              <button key={k} onClick={() => chip(k)} disabled={live.busy}
                className={`rounded-full border px-3 py-1.5 text-[12.5px] transition cursor-pointer disabled:opacity-40 ${(k === 'walk' || k === 'solution') && !sol ? 'border-line text-faint' : 'border-line text-mute hover:border-accent/60 hover:text-text'}`}>{t}</button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <textarea id="tq" value={q} onChange={(e) => setQ(e.target.value)} rows={2} placeholder={inSession ? "Talk to Mochi while you work" : "Ask anything, in any language"}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (q.trim()) send(q.trim()); } }}
              className="min-h-[52px] flex-1 resize-none rounded-xl border border-line bg-[#0e0e0f] px-3.5 py-2.5 text-[14.5px] outline-none placeholder:text-faint focus:border-[#3a3a3d]" />
            <button onClick={() => q.trim() && send(q.trim())} disabled={(inSession ? !!sess?.busy : live.busy) || !q.trim()} className="h-[52px] rounded-xl bg-accent px-4 text-[14px] font-medium text-[#1a0d08] disabled:opacity-40 cursor-pointer">Send</button>
          </div>
        </div>
      )}
      {toast && <div className="rise absolute bottom-28 left-5 right-5 rounded-xl border border-accent/40 bg-[#1a1311] px-4 py-3 text-[13.5px]">{toast}</div>}
    {s.roam && s.view !== 'start' && <Roamer onPet={onPet} level={levelNow()} onHome={() => setState((x) => { x.roam = false; })} />}
    </aside>
  );
}

function Welcome({ kind, view }: { kind: string; view: string }) {
  if (kind === 'lesson') return <p>I'm right here. When you get to solving it, write your plan in the approach box in any form, even pseudocode or Hebrew or Arabic, and ask me to check the idea before you write Python. Stuck anywhere? Just say where.</p>;
  if (kind === 'drill') return <p>This drill is about getting your hands used to Python again. If you forget how to write something, ask me right away. That's exactly what drills are for.</p>;
  if (kind === 'free') return <p>Paste any problem on the left, and let's work through it together. Start with your approach, even if it's rough.</p>;
  if (view === 'kit') return <p>Want to practise? I can be your interviewer: introductions, behavioral questions, or talking through a problem out loud.</p>;
  return <p>Hi. I'm Mochi, your teacher. Start with the Python refresh to warm up your hands, then the lessons. You can talk to me on every page. And yes, you can pet me.</p>;
}
