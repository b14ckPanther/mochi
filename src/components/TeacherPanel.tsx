'use client';
import dynamic from 'next/dynamic';
import MochiGlow from '@/components/teacher/MochiGlow';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ask, canSolution, checkConnection, cleanReply, ctxOf, parseWalk, playOnBoard, react, splitBlock, useLive, type Mood } from '@/lib/teacher';
import { item, setState, useAppState } from '@/lib/store';
import { mdToHtml, Sprout } from './ui';
import { play } from '@/lib/sfx';
import { afterProgress, levelNow } from '@/lib/progress';
import { endSession, learnerDone, learnerShow, learnerStuck, sayToAgent, startSession, useSession } from '@/lib/agent';

import Roamer, { pendingGrab } from './Roamer';
import Drawing from './Drawing';
import { confirmUI } from './Confirm';
import { useInApp } from '@/lib/appmode';
import { lockScroll, reducedMotion, setTeacherOpen, useIsPhone, useSwipeDown, useTeacherOpen } from './phone';
const TeacherScene = dynamic(() => import('./teacher/TeacherScene'), { ssr: false, loading: () => <MochiGlow /> });

type Chip = [string, string];

export default function TeacherPanel() {
  const s = useAppState();
  const live = useLive();
  const app = useInApp();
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
  const panel = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  // on phones the panel is a bottom sheet, opened from the floating Mochi button
  const phone = useIsPhone();
  const open = useTeacherOpen();
  const sheet = phone && open;
  const close = () => { play('close'); setTeacherOpen(false); };
  const swipe = useSwipeDown(panel, () => setTeacherOpen(false));
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => { lockScroll('teacher', sheet); return () => lockScroll('teacher', false); }, [sheet]);
  useEffect(() => {
    if (!sheet) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="alertdialog"]')) setTeacherOpen(false); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [sheet]);
  useEffect(() => { if (!phone) setTeacherOpen(false); }, [phone]);
  useEffect(() => { setTeacherOpen(false); }, [view]);
  // the sprout's light spills onto the workspace at Mochi's height
  useEffect(() => {
    const a = panel.current, st = stage.current; if (!a || !st) return;
    const set = () => { const h = a.clientHeight || 1; a.style.setProperty('--spill-y', `${Math.round(((st.offsetTop + st.offsetHeight - 170) / h) * 100)}%`); };
    const ro = new ResizeObserver(set); ro.observe(a); ro.observe(st); set();
    return () => ro.disconnect();
  }, []);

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
    // a pet only gets a spoken reply when messages aren't counted; otherwise it's just the laugh
    if (live.connected && !live.busy && live.allowance?.limit === null && now - lastPet.current > 120000) { lastPet.current = now; ask(view, 'PETTED', 'pets Mochi'); }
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
      const btn = document.createElement('button'); btn.className = 'wbtn btn btn-xs mt-[-4px] mb-3';
      btn.textContent = 'Watch Mochi type this';
      btn.onclick = () => { if (!playOnBoard(splitBlock(p.textContent || ''), 'Watch me type')) setToast('Open a lesson or drill to use the board.'); };
      p.after(btn);
    });
    b.scrollTop = b.scrollHeight;
  });

  const busy = live.busy || !!(inSession && sess?.busy);
  const lastDraw = inSession && sess ? sess.feed.map((f) => f.kind).lastIndexOf('draw') : -1;
  const canSend = !((inSession ? !!sess?.busy : live.busy) || !q.trim());

  // what Mochi said last, so the closed sheet can show an unread dot and a one-line peek
  const said = useMemo(() => {
    if (inSession && sess) {
      const talk = sess.feed.filter((f) => f.kind === 'say' || f.kind === 'turn');
      const f = talk[talk.length - 1];
      return { key: 's' + sess.id, n: talk.length, text: !f ? '' : f.kind === 'say' ? f.text : f.kind === 'turn' ? 'Your turn. ' + f.task : '' };
    }
    const a = chat.filter((m) => m.role === 'assistant'); const m = a[a.length - 1];
    return { key: 'c' + view, n: a.length, text: !m ? '' : parseWalk(m.content).length >= 2 ? 'I typed it out on the board, step by step.' : cleanReply(m.content) };
  }, [inSession, sess, chat, view]);
  const seen = useRef({ key: '', n: 0 });
  const [unread, setUnread] = useState(false);
  const [peek, setPeek] = useState<string | null>(null);
  useEffect(() => {
    const was = seen.current; seen.current = { key: said.key, n: said.n };
    if (was.key !== said.key || said.n <= was.n || !phone || open) return;
    setUnread(true); setPeek(plain(said.text));
  }, [said, phone, open]);
  useEffect(() => { if (open) { setUnread(false); setPeek(null); } }, [open]);
  useEffect(() => { setUnread(false); setPeek(null); }, [view]);
  useEffect(() => { if (peek) { const t = setTimeout(() => setPeek(null), 7000); return () => clearTimeout(t); } }, [peek]);

  // while a live session types or points in the editor, the sheet steps aside so the code shows
  const lastAct = inSession && sess && sess.feed.length && sess.feed[sess.feed.length - 1].kind === 'act' ? sess.feed.length : 0;
  useEffect(() => {
    if (!lastAct || !phone || !open) return;
    setTeacherOpen(false);
    const ed = document.querySelector('main .monaco-editor'); if (!ed) return;
    const r = ed.getBoundingClientRect();
    if (r.top < 70 || r.top > innerHeight * 0.45) ed.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [lastAct]);
  return (<>
    {/* on phones: a scrim behind the sheet, so a tap outside it closes it */}
    <div className="t-scrim lg:hidden" data-open={sheet} onClick={close} aria-hidden="true" />
    <aside ref={panel} data-busy={busy} data-home={s.view === 'start'} data-open={sheet} inert={phone && !open}
      role={phone ? 'dialog' : undefined} aria-modal={sheet || undefined} aria-label={phone ? 'Mochi, your teacher' : undefined}
      className="t-sheet flex flex-col bg-[#0c0c0d] lg:fixed lg:right-0 lg:top-0 lg:z-20 lg:h-screen lg:w-[var(--panel)] lg:shadow-[inset_1px_0_0_rgb(242_233_221/0.07)]">
      <div className="spill max-lg:hidden" aria-hidden="true" />
      <div className="t-grab lg:hidden" {...swipe}><span /></div>
      <header {...(phone ? swipe : {})} className="relative z-10 flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-4 max-lg:gap-2 max-lg:pl-5 max-lg:pr-3 max-lg:pt-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <Sprout size={16} />
          <span className="font-display text-[19px] font-extrabold leading-none tracking-[-0.02em]">Mochi</span>
          <span title={live.busy ? 'thinking' : live.connected ? 'your teacher' : live.connected === false ? 'not connected' : undefined} className="flex min-w-0 items-center gap-1.5 truncate text-[12.5px] text-mute">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${busy ? 'glow-dot !h-1.5 !w-1.5' : live.connected ? 'bg-good' : live.connected === false ? 'bg-bad' : 'bg-faint'}`} />
            <span className={live.busy ? 'max-lg:hidden' : 'min-[1024px]:max-[1360px]:hidden max-lg:hidden'}>{live.busy ? 'thinking' : live.connected ? 'your teacher' : live.connected === false ? 'not connected' : ''}</span>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {live.allowance && live.allowance.limit !== null && app ? (
            <span className="pill py-[6px] text-[12.5px]">Haiku 5.5</span>
          ) : live.allowance && live.allowance.limit !== null ? (
            <button onClick={() => setState((x) => { x.view = 'key'; })} title="Free plans run on Haiku. Add your own Claude key to pick any model, with no daily limit." className="pill py-[6px] text-[12.5px] cursor-pointer">Haiku 5.5</button>
          ) : (
            <select aria-label="Model" value={s.model} onChange={(e) => setState((x) => { x.model = e.target.value; })} className="select">
              <option value="claude-opus-5-5">Opus 5.5</option><option value="claude-sonnet-5-5">Sonnet 5.5</option><option value="claude-haiku-5-5">Haiku 5.5</option>
            </select>
          )}
          <button onClick={() => setHistory((h) => !h)} aria-pressed={history} className="pill py-[6px] text-[12.5px]">{history ? 'Latest' : 'History'}</button>
          <button ref={closeBtn} onClick={close} aria-label="Close Mochi" className="t-close lg:hidden">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="m3.5 6 4.5 4.5L12.5 6" /></svg>
          </button>
        </div>
      </header>

      <div ref={stage} className={`relative min-h-[clamp(190px,28vh,262px)] flex-1 max-lg:min-h-0 max-lg:flex-none ${s.view === 'start' || s.roam ? 'max-lg:h-[150px]' : 'max-lg:h-[clamp(150px,24dvh,240px)]'}`}>
        <div className="stage-floor" style={{ opacity: s.view === 'start' || s.roam ? 0.35 : busy ? 1.4 : 1 }} />
        {s.view === 'start' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-10 text-center">
            <Sprout size={22} className="opacity-80" />
            <p className="max-w-[240px] text-[14px] leading-relaxed text-mute">Mochi is on the home page with you.</p>
          </div>
        ) : s.roam ? (
          <div className="absolute inset-0 grid place-items-center px-10 text-center">
            <div><p className="text-[14px] leading-relaxed text-mute">Mochi is out, looking at your work. Drop it back here to bring it home.</p>
              <button onClick={() => setState((x) => { x.roam = false; })} className="btn btn-sm mt-4">Call Mochi back</button></div>
          </div>
        ) : (
          <div className="absolute inset-x-0 bottom-0 h-[min(100%,400px)] w-full"
            onPointerDownCapture={(e) => { if (e.button === 0) pull.current = { x: e.clientX, y: e.clientY }; }}
            onPointerMoveCapture={(e) => { const p = pull.current; if (!p) return; if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 26 && (phone ? outside(stage.current, e) : e.clientX < window.innerWidth - 300)) { pull.current = null; pendingGrab.current = { x: e.clientX, y: e.clientY }; setState((x) => { x.roam = true; }); if (phone) setTeacherOpen(false); } }}
            onPointerUpCapture={() => { pull.current = null; }}>
            <TeacherScene mood={mood} onPet={onPet} level={levelNow()} className="h-full w-full" />
          </div>
        )}
        {!s.roam && s.view !== 'start' && <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-[12px] text-faint">Pet me, or pull me out onto the page</div>}
      </div>

      <div ref={bubble} className="relative min-h-0 shrink overflow-y-auto px-5 pb-4 pt-3 [mask-image:linear-gradient(to_bottom,transparent,black_14px)] max-lg:flex-1 max-lg:overscroll-contain max-lg:[mask-image:none]">
        {live.connected !== false && (ctx.kind === 'lesson' || ctx.kind === 'drill') && !inSession && !history && (
          <div className="mb-4 grid grid-cols-2 gap-2">
            <button onClick={() => startSession(view, 'guide')} title="Mochi plans it in your editor. You write the code." className="sheet-lit group rounded-[18px] px-4 py-3.5 text-left transition duration-300 hover:brightness-125 cursor-pointer">
              <div className="text-[14px] font-medium text-text">Guide me step by step</div><div className="mt-1 text-[12.5px] leading-snug text-mute [@media(max-height:860px)]:hidden">Mochi plans it in your editor. You write the code.</div></button>
            <button onClick={async () => { if (ctx.kind === 'lesson' && !sol && !(await confirmUI('Mochi will solve it live in your editor. You learn more if you try first.', 'Solve it with me', 'Let me try first'))) return; startSession(view, 'solve'); }} title="Watch Mochi solve it live, with comments." className="sheet group rounded-[18px] px-4 py-3.5 text-left transition duration-300 hover:bg-white/[0.04] cursor-pointer">
              <div className="text-[14px] font-medium text-text">Solve it with me</div><div className="mt-1 text-[12.5px] leading-snug text-mute [@media(max-height:860px)]:hidden">Watch Mochi solve it live, with comments.</div></button>
          </div>
        )}
        {inSession && sess ? (
          <div className="space-y-3 pb-2">
            <div className="flex items-center justify-between text-[12.5px] text-soft"><span className="flex items-center gap-2"><span className="glow-dot !h-[6px] !w-[6px]" />Live session · {sess.mode === 'guide' ? 'guiding you' : 'solving with you'}</span>
              <button onClick={endSession} className="btn btn-xs">End session</button></div>
            {/* drawings sit in the feed where Mochi made them, small; only the newest is open */}
            {sess.feed.map((f, i) => f.kind === 'say' ? <div key={i} className="rise prose-t speech text-[14.5px]" dangerouslySetInnerHTML={{ __html: mdToHtml(f.text) }} />
              : f.kind === 'draw' ? (i === lastDraw ? <Drawing key={i} code={f.code} title={f.title} /> : <OldDrawing key={i} code={f.code} title={f.title} />)
              : f.kind === 'act' ? <div key={i} className="rise flex items-center gap-2 pl-1 font-mono text-[12.5px] text-mute"><span className="h-1 w-1 rounded-full bg-accent" />{f.text}</div>
              : f.kind === 'me' ? <div key={i} className="rise speech-me">{f.text}</div>
              : <div key={i} className={`rise rounded-[20px] px-4 py-3.5 ${i === sess.feed.length - 1 && sess.waiting && !sess.solved ? 'sheet-lit' : 'sheet opacity-60'}`}>
                  <div className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-hot"><Sprout size={12} />Your turn{f.minutes ? <span className="font-normal text-mute"> · {f.minutes} min</span> : ''}</div>
                  <div className="prose-t text-[14.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: mdToHtml(f.task) }} />
                  {i === sess.feed.length - 1 && sess.waiting && !sess.solved && <div className="mt-3 flex flex-wrap gap-1.5">
                    <button onClick={learnerDone} className="btn btn-primary btn-xs">Done, check it</button>
                    <button onClick={learnerStuck} className="btn btn-xs">I'm stuck</button>
                    <button onClick={learnerShow} className="btn btn-xs">Show me this step</button></div>}
                </div>)}
            {sess.busy && <div className="pulse pl-1 text-[13px] text-mute">Mochi is working…</div>}
            {sess.solved && !sess.busy && <div className="rise sheet-lit rounded-[20px] px-4 py-3.5">
                <div className="flex items-center gap-2 text-[13px] font-medium text-good"><Sprout size={12} />Solved. Every test passes.</div>
                <p className="mt-1 text-[13.5px] leading-relaxed text-soft">That's the whole problem. Mochi won't hand out more steps here.</p>
                <button onClick={endSession} className="btn btn-primary btn-xs mt-3">End session</button>
              </div>}
            {sess.error && (isLimit(sess.error) ? <LimitCard code={sess.error} /> : <p className="text-[13px] text-bad">{sess.error}</p>)}
          </div>
        ) : live.connected === false ? (
          <div className="rise speech text-[14.5px]">
            <p className="mb-2 font-medium">Connect me to Claude</p>
            <ol className="ml-4 list-decimal space-y-1 text-soft">
              <li>In the project folder, copy <code className="text-text">.env.local.example</code> to <code className="text-text">.env.local</code></li>
              <li>Paste your Claude API key after <code className="text-text">ANTHROPIC_API_KEY=</code></li>
              <li>Restart <code className="text-text">pnpm dev</code></li>
            </ol>
            <p className="mt-3 text-mute">The key stays on your Mac. It's only used by the local server, never sent to the browser.</p>
          </div>
        ) : history ? (
          <div className="space-y-4 pt-1">
            {chat.length === 0 && <p className="text-[14px] text-mute">Nothing here yet.</p>}
            {chat.map((m, i) => m.role === 'user'
              ? <div key={i} className="speech-me">{m.show || m.content}</div>
              : <div key={i} className="prose-t text-[14.5px] leading-relaxed text-text/90" dangerouslySetInnerHTML={{ __html: parseWalk(m.content).length >= 2 ? '<p>I typed this one out on the board.</p>' : mdToHtml(m.content) }} />)}
          </div>
        ) : (
          <div key={last ? chat.length : 0} className="rise speech">
            {live.busy && !showing ? <span className="pulse text-mute">Thinking…</span>
              : isWalk ? <div><p className="mb-3">{live.busy ? 'Getting the board ready…' : 'I typed it out on the board, step by step.'}</p>
                  {!live.busy && last && <button className="btn btn-xs" onClick={() => playOnBoard(parseWalk(last.content), 'Typing it with you')}>Replay on the board</button>}</div>
              : showing ? <div className="prose-t" dangerouslySetInnerHTML={{ __html: mdToHtml(showing) }} />
              : <Welcome kind={ctx.kind} view={view} />}
            {live.error && (isLimit(live.error) ? <div className="mt-3"><LimitCard code={live.error} /></div> : <p className="mt-3 text-[13.5px] text-bad">{live.error}</p>)}
          </div>
        )}
        {!history && chat.length > 0 && !live.busy && chat[chat.length - 1].role === 'user' && null}
      </div>

      {live.connected !== false && (
        <div className="relative shrink-0 px-4 pb-4 pt-3 shadow-[inset_0_1px_0_rgb(242_233_221/0.06)] max-lg:pb-[calc(12px+env(safe-area-inset-bottom))]">
          <div className={`t-chips mb-3 flex flex-wrap gap-1.5 max-lg:flex-nowrap ${inSession ? 'hidden' : ''}`}>
            {chips.map(([k, t]) => { const locked = (k === 'walk' || k === 'solution') && !sol; return (
              <button key={k} onClick={() => chip(k)} disabled={live.busy} title={locked ? 'Unlocks after 3 hints, one full submit, or 30 minutes of trying.' : undefined}
                className={`pill ${locked ? 'pill-locked' : ''}`}>{locked && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>}{t}</button>); })}
          </div>
          <div className="well flex items-end gap-2 rounded-[22px] p-1.5 pl-4 transition-shadow focus-within:shadow-[inset_0_0_0_1px_rgb(255_164_94/0.45),0_0_0_4px_rgb(255_164_94/0.07)]">
            <textarea id="tq" value={q} onChange={(e) => setQ(e.target.value)} rows={2} placeholder={inSession ? "Talk to Mochi while you work" : "Ask anything, in any language"}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (q.trim()) send(q.trim()); } }}
              className="min-h-[48px] flex-1 resize-none bg-transparent py-2.5 text-[14.5px] leading-relaxed text-text outline-none placeholder:text-faint max-lg:text-[16px]" />
            <button onClick={() => q.trim() && send(q.trim())} disabled={!canSend} className="btn btn-primary btn-sm shrink-0">Send</button>
          </div>
          <Left />
        </div>
      )}
      {toast && <div role="status" className="rise sheet-lit absolute bottom-32 left-5 right-5 z-20 rounded-2xl bg-[#17120f] px-4 py-3 text-[13.5px]">{toast}</div>}
    {s.roam && s.view !== 'start' && <Roamer onPet={onPet} level={levelNow()} onHome={() => setState((x) => { x.roam = false; })} />}
    </aside>
    <MochiButton open={sheet} busy={busy} unread={unread} peek={peek} onOpen={() => { play('open'); setTeacherOpen(true); }} onPeekDone={() => setPeek(null)} />
  </>);
}

/** An earlier drawing, folded to one line so it doesn't take over the feed. */
function OldDrawing({ code, title }: { code: string; title: string }) {
  const [open, setOpen] = useState(false);
  if (open) return <div><Drawing code={code} title={title} /><button onClick={() => setOpen(false)} className="btn btn-ghost btn-xs mt-1">Fold it</button></div>;
  return <div className="flex items-center gap-2 pl-1 font-mono text-[12.5px] text-mute"><span className="h-1 w-1 rounded-full bg-accent" />Drew: {title || 'a diagram'}
    <button onClick={() => setOpen(true)} className="btn btn-ghost btn-xs !py-0.5 font-sans">Show</button></div>;
}

const isLimit = (code: string) => /^(LIMIT_|BUSY_TODAY)/.test(code);


/** Today's messages are spent: say so warmly, and show the next step that fits the plan. */
function LimitCard({ code }: { code: string }) {
  const app = useInApp();
  const guest = code === 'LIMIT_GUEST';
  if (app)
    return (
      <div className="rise sheet-lit rounded-[20px] px-4 py-3.5 text-[14px] leading-relaxed">
        <p className="font-medium text-text">{code === 'BUSY_TODAY' ? 'Mochi is resting for today' : 'That’s all of today’s messages'}</p>
        <p className="mt-1 text-soft">Mochi is back tomorrow. Lessons, drills and grading keep working in the meantime.</p>
      </div>
    );
  const busy = code === 'BUSY_TODAY';
  return (
    <div className="rise sheet-lit rounded-[20px] px-4 py-3.5 text-[14px] leading-relaxed">
      <p className="font-medium text-text">{busy ? 'Mochi is resting for today' : guest ? 'That’s today’s 3 free messages' : 'That’s all 15 messages for today'}</p>
      <p className="mt-1 text-soft">
        {busy
          ? 'So many people practiced today that Mochi hit its daily budget. Everything else still works, and Mochi is back tomorrow.'
          : guest
            ? 'Sign in free for 15 a day, and your progress on every device. Lessons, drills and grading never count.'
            : 'Mochi is back tomorrow. Lessons, drills, grading and the mock test keep working in the meantime. Or add your own Claude key for no limit.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {guest ? <a href="/signin?mode=signup" className="btn btn-primary btn-xs inline-flex">Sign in free</a> : null}
        <button onClick={() => setState((x) => { x.view = 'key'; })} className={`btn btn-xs inline-flex ${guest ? '' : 'btn-primary'}`}>Use your own key</button>
      </div>
    </div>
  );
}

/** A quiet count under the message box, only when messages are counted. */
function Left() {
  const a = useLive().allowance;
  if (!a || a.limit === null || a.left === null) return null;
  return (
    <p className="mt-2 px-2 text-[12.5px] text-mute" aria-live="polite">
      {a.left === 0 ? 'No messages left today' : `${a.left} of ${a.limit} messages left today`}
      {a.plan === 'guest' ? <> · <a href="/signin?mode=signup" className="text-soft underline decoration-line underline-offset-4 hover:text-text">sign in for {15}</a></> : null}
    </p>
  );
}

const outside = (el: HTMLElement | null, e: { clientX: number; clientY: number }) => {
  const r = el?.getBoundingClientRect(); return !r || e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right;
};

/** A reply as one plain line, for the peek bubble on the closed sheet. */
function plain(t: string) {
  return t.replace(/```[\s\S]*?(```|$)/g, ' ').replace(/^\s*\[mood:\w+\]\s*/, '').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();
}

/** Phones only: Mochi waits in the corner above the tab bar. Tap to open the sheet. */
function MochiButton({ open, busy, unread, peek, onOpen, onPeekDone }: { open: boolean; busy: boolean; unread: boolean; peek: string | null; onOpen: () => void; onPeekDone: () => void }) {
  // like a native app: it steps aside while you scroll down through the work, and comes back when you scroll up
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY, d = y - last; if (Math.abs(d) < 8) return; last = y;
      const end = y + innerHeight >= document.documentElement.scrollHeight - 40;
      setTucked(d > 0 && y > 120 && !end);
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { if (peek || busy) setTucked(false); }, [peek, busy]);
  return (
    <div className="m-fab-wrap lg:hidden" data-hidden={open} data-tucked={tucked && !peek}>
      {peek && <div className="m-peek rise" role="status">
        <button onClick={onOpen} className="m-peek-text"><span className="sr-only">Mochi says: </span><span className="truncate">{peek}</span></button>
        <button onClick={onPeekDone} aria-label="Hide this message" className="m-peek-x">
          <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m2 2 6 6M8 2 2 8" /></svg></button>
      </div>}
      <button data-mochi-fab onClick={onOpen} data-busy={busy} aria-label={unread ? 'Open Mochi, new message' : 'Open Mochi'} aria-haspopup="dialog" aria-expanded={open} className="m-fab">
        <span className="m-fab-body" aria-hidden="true"><i /><i /></span>
        <Sprout size={15} className="m-fab-sprout" />
        {unread && <span className="m-fab-dot" aria-hidden="true" />}
      </button>
    </div>
  );
}


function Welcome({ kind, view }: { kind: string; view: string }) {
  if (kind === 'lesson') return <p>I'm right here. When you get to solving it, write your plan in the approach box in any form, even pseudocode or Hebrew or Arabic, and ask me to check the idea before you write code. Stuck anywhere? Just say where.</p>;
  if (kind === 'drill') return <p>This drill is about getting your hands used to Python again. If you forget how to write something, ask me right away. That's exactly what drills are for.</p>;
  if (kind === 'free') return <p>Paste any problem on the left, and let's work through it together. Start with your approach, even if it's rough.</p>;
  if (view === 'kit') return <p>Want to practise? I can be your interviewer: introductions, behavioral questions, or talking through a problem out loud.</p>;
  return <p>Hi. I'm Mochi, your teacher. Start with the Python refresh to warm up your hands, then the lessons. You can talk to me on every page. And yes, you can pet me.</p>;
}
