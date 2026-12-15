'use client';
import { claudeHeaders, readKey } from './ownkey-client';
import { fnName, jsStub, langInfo, type Lang } from './lang';
import { useSyncExternalStore } from 'react';
import { CX, DRILLS, LESSONS, REFS } from './content';
import { getState, item, passed, setState, type ChatMsg } from './store';
import { play } from './sfx';
import { MOODS } from './prompt';

export type Mood = 'idle' | 'thinking' | 'talking' | 'pointing' | 'celebrate' | 'encourage' | 'happy' | 'laugh' | 'nervous' | 'sad' | 'sleep';

/* ---------- live teacher state (not saved) ---------- */
/** today's messages: null limit means no cap (the owner, or local development) */
export type Allowance = { plan: 'guest' | 'account' | 'owner' | 'own'; limit: number | null; left: number | null; model: string | null };
type Live = { asleep: boolean; mood: Mood; busy: boolean; stream: string; error: string | null; connected: boolean | null; allowance: Allowance | null };
let live: Live = { asleep: false, mood: 'idle', busy: false, stream: '', error: null, connected: null, allowance: null };
const subs = new Set<() => void>();
const setLive = (p: Partial<Live>) => { live = { ...live, ...p }; subs.forEach((f) => f()); };
/** Ask the server how many messages are left today. */
export async function refreshAllowance() {
  // their own key: no count, any model
  if (readKey()) { setLive({ allowance: { plan: 'own', limit: null, left: null, model: null } }); return; }
  try { const r = await fetch('/api/usage', { cache: 'no-store' }); if (r.ok) setLive({ allowance: (await r.json()) as Allowance }); } catch { /* keep the last one */ }
}
/** Mochi can't answer once today's messages are spent: pets and other free things wait too */
export const outOfMessages = () => live.allowance?.left === 0;
/** Why the last ask failed, if it did (read right after ask() returns null). */
export const lastAskError = () => live.error;
export const isAsking = () => live.busy;
/** The server said no: say why, kindly, and with what to do next. */
export function limitMessage(body: { error?: string; plan?: string; limit?: number | null }): string {
  if (body.error === 'BUSY_TODAY') return 'BUSY_TODAY';
  return body.plan === 'account' ? 'LIMIT_ACCOUNT' : 'LIMIT_GUEST';
}
export const useLive = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => live, () => live);

let moodTimer: ReturnType<typeof setTimeout> | null = null;
/** Show a mood for a while, then settle back to idle. */
export function react(mood: Mood, ms = 4500) {
  if (moodTimer) clearTimeout(moodTimer);
  setLive({ mood });
  if (mood !== 'idle') moodTimer = setTimeout(() => { if (!live.busy) setLive({ mood: 'idle' }); }, ms);
}
export function holdMood(mood: Mood) { if (moodTimer) clearTimeout(moodTimer); setLive({ mood }); }

/* ---------- sleeping after 2 minutes without input ---------- */
export const SLEEP_AFTER_MS = 120_000;
/** Things that keep Mochi awake (for example the agent typing). */
export const sleepBlockers: Array<() => boolean> = [];
export const isAsleep = () => live.asleep;
let lastInput = Date.now(); let snoreTimer: ReturnType<typeof setInterval> | null = null;
function fallAsleep() {
  if (live.asleep) return; setLive({ asleep: true }); 
  snoreTimer = setInterval(() => { if (live.asleep) play('snore'); }, 3600);
  setTimeout(() => { if (live.asleep) play('snore'); }, 1200);
}
function wakeUp() {
  if (!live.asleep) return; if (snoreTimer) clearInterval(snoreTimer); snoreTimer = null;
  setLive({ asleep: false }); play('poke'); react('nervous', 700); setTimeout(() => react('happy', 2200), 700);
}
/** Starts the idle watcher. Returns a cleanup. */
export function watchSleep() {
  const touch = () => { lastInput = Date.now(); wakeUp(); };
  const evs = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;
  evs.forEach((e) => window.addEventListener(e, touch, { passive: true }));
  const t = setInterval(() => {
    if (live.asleep) return;
    if (live.busy || sleepBlockers.some((f) => f()) || document.hidden) { lastInput = Date.now(); return; }
    if (Date.now() - lastInput > SLEEP_AFTER_MS) fallAsleep();
  }, 2000);
  return () => { evs.forEach((e) => window.removeEventListener(e, touch)); clearInterval(t); if (snoreTimer) clearInterval(snoreTimer); };
}

export async function checkConnection() {
  if (readKey()) setLive({ connected: true });
  else try { const r = await fetch('/api/tutor'); const j = await r.json(); setLive({ connected: !!j.connected }); } catch { setLive({ connected: false }); }
  void refreshAllowance();
}

/* ---------- what the teacher sees ---------- */
/** which language the learner answers in; the reference stays Python, and Mochi translates */
function langLine(lang: Lang | undefined, id: string): string {
  if (lang !== 'javascript') return 'Language: the learner answers in Python 3.';
  return `Language: the learner answers in JAVASCRIPT, not Python. Their function is ${fnName(id, 'javascript')}(...) and returns the same values a Python solution would (arrays for lists, plain objects for dicts). Write every code example, hint, line you type and fix in JavaScript. The reference solution below is Python: use it for the logic only and never show it as Python.`;
}
const strip = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
export type Ctx = { kind: 'lesson' | 'drill' | 'free' | 'mock' | 'page'; id?: string };
export function ctxOf(view: string): Ctx {
  if (view.startsWith('drill:')) return { kind: 'drill', id: view.slice(6) };
  if (LESSONS.some((l: { id: string }) => l.id === view)) return { kind: 'lesson', id: view };
  if (view === 'free') return { kind: 'free' };
  return { kind: 'page' };
}
export function contextFor(view: string): string { return contextText(view); }
function contextText(view: string): string {
  const s = getState(); const c = ctxOf(view);
  if (c.kind === 'lesson') {
    const l = LESSONS.find((x: { id: string }) => x.id === c.id); const it = item(s, l.id);
    const stageName = ['reading why it matters', 'reading the idea', 'watching the step-by-step animation', 'doing the quick check', 'solving the problem'][Math.min(it.stage, 4)];
    return `Page: Lesson ${l.n} of 10, "${l.title}". Pattern: ${l.pattern}. The learner is currently ${stageName}.
Lesson idea shown to the learner:\n${strip(l.idea)}
Problem:\n${strip(l.statement)}
${langLine(s.lang, l.id)}
Function name: ${fnName(l.id, s.lang ?? 'python')}. Hints unlocked: ${it.hints}/3. Minutes on this problem: ${it.t0 ? Math.round((Date.now() - it.t0) / 60000) : 0}.
The learner's approach notes:\n${it.approach.trim() || '(empty)'}
The learner's current code:\n\`\`\`${langInfo(s.lang ?? 'python').fence}\n${(s.lang === 'javascript' ? it.codeJs ?? jsStub(l.stub) : it.code ?? l.stub)}\n\`\`\`
Last test run: ${it.lastRun ? it.lastRun.text : 'not run yet'}
The learner's interview explanation (complexity + why):\n${it.explain.trim() || '(empty)'}
Expected complexity: ${CX[l.id].best}. Brute force: ${CX[l.id].brute}.
TEACHER-ONLY reference solution:\n\`\`\`python\n${REFS[l.id]}\n\`\`\``;
  }
  if (c.kind === 'drill') {
    const d = DRILLS.find((x: { id: string }) => x.id === c.id); const it = item(s, 'd_' + d.id);
    return `Page: Python refresh drill ${d.n}/10, "${d.title}" (practising: ${d.skill}). This is about syntax and hand-writing fluency, so be generous with syntax help.
Task:\n${strip(d.statement)}
The learner's current code:\n\`\`\`python\n${it.code ?? d.stub}\n\`\`\`
Last test run: ${it.lastRun ? it.lastRun.text : 'not run yet'}`;
  }
  if (c.kind === 'free') { const f = s.free;
    return `Page: Free practice. The learner pasted their own problem.\nProblem:\n${f.problem.trim() || '(not pasted yet)'}\nThe learner's approach notes:\n${f.approach.trim() || '(empty)'}\nThe learner's code:\n\`\`\`python\n${f.code}\n\`\`\`\nLast run output:\n${(f.out || '(not run yet)').slice(0, 1500)}`; }
  if (view === 'kit') return 'Page: Interview kit (introducing yourself, talking through problems, complexity, Python operation costs, edge cases, Amazon Leadership Principles, work simulation tips). The learner may want to be quizzed, or practise behavioral questions or their self-introduction with you as the interviewer.';
  return `Page: ${view === 'mock' ? 'Mock OA overview (not during a mock)' : view === 'lc' ? 'LeetCode practice list' : view === 'sheet' ? 'Cheat sheet' : view === 'drills' ? 'Python refresh overview' : 'Home'}. General chat.`;
}
function profile(): string {
  const s = getState();
  const me = s.profile.trim() ? `Learner's profile, in their words:\n${s.profile.trim()}\n` : '';
  const done = LESSONS.filter((l: { id: string }) => passed(item(s, l.id))).map((l: { n: number }) => l.n);
  const drills = DRILLS.filter((d: { id: string }) => passed(item(s, 'd_' + d.id))).length;
  return me + `Progress: Python refresh drills passed ${drills}/10. Lessons passed: ${done.length ? done.join(', ') : 'none yet'} of 10.` + (s.notes.length ? `\nThings you noted about the learner before:\n- ${s.notes.join('\n- ')}` : '');
}

/* ---------- talking ---------- */
export const chatKey = (view: string) => view;
const MOOD_RE = /^\s*\[mood:(\w+)\]\s*/;
export function cleanReply(t: string) { return t.replace(MOOD_RE, '').replace(/\n?NOTE:[^\n]*\s*$/, '').trim(); }

export async function ask(view: string, text: string, show?: string): Promise<string | null> {
  if (live.busy || !text.trim()) return null;
  const key = chatKey(view);
  setState((s) => { (s.chats[key] ||= []).push({ role: 'user', content: text, show: show || text }); });
  setLive({ busy: true, stream: '', error: null }); holdMood('thinking');
  const hist: ChatMsg[] = getState().chats[key].slice(-16);
  const msgs = hist.map((m, i) => ({ role: m.role, content: i === hist.length - 1 ? `<context>\n${contextText(view)}\n\n${profile()}\n</context>\n\n${m.content}` : m.content }));
  let txt = '';
  try {
    const r = await fetch('/api/tutor', { method: 'POST', headers: claudeHeaders(), body: JSON.stringify({ messages: msgs, model: getState().model }) });
    if (r.status === 401) throw new Error('NO_KEY');
    if (r.status === 429) { const j = await r.json().catch(() => ({})); throw new Error(limitMessage(j)); }
    if (!r.ok || !r.body) throw new Error('ERR_OTHER:' + r.status);
    const rd = r.body.getReader(); const dec = new TextDecoder();
    for (;;) {
      const { value, done } = await rd.read(); if (done) break;
      txt += dec.decode(value, { stream: true });
      const nul = txt.indexOf('\u0000'); if (nul >= 0) throw new Error(txt.slice(nul + 1));
      const m = txt.match(MOOD_RE);
      if (m || txt.length > 20) { if (live.mood !== 'talking' && !/^\s*STEP:/.test(cleanReply(txt))) holdMood('talking'); }
      setLive({ stream: txt });
    }
  } catch (e) {
    const code = String((e as Error).message);
    const msg = /^(LIMIT_|BUSY_TODAY)/.test(code) ? code : code === 'NO_KEY' ? 'NO_KEY' : code === 'ERR_KEY' ? (readKey() ? 'Your Claude key was not accepted. Check it on the Your Claude key page.' : 'Your API key was not accepted. Check .env.local.') : code === 'ERR_RATE' ? 'Too many requests right now. Wait a few seconds and try again.' : code === 'ERR_BUSY' ? 'The API is busy right now. Try again in a moment.' : 'Something went wrong: ' + code.replace('ERR_OTHER:', '');
    setState((s) => { s.chats[key].pop(); });
    setLive({ busy: false, stream: '', error: msg }); react(msg.startsWith('LIMIT') ? 'encourage' : 'sad', 3000);
    void refreshAllowance();
    return null;
  }
  const m = txt.match(MOOD_RE); const mood = m && (MOODS as readonly string[]).includes(m[1]) ? (m[1] as Mood) : 'happy';
  const note = txt.match(/\n?NOTE:\s*(.+)\s*$/);
  const clean = cleanReply(txt);
  setState((s) => {
    s.chats[key].push({ role: 'assistant', content: clean });
    if (note) { const n = note[1].trim(); if (n && !s.notes.includes(n)) s.notes = [...s.notes, n].slice(-15); }
  });
  setLive({ busy: false, stream: '' }); react(mood, 6000);
  void refreshAllowance();
  return clean;
}

export function canSolution(view: string) {
  const c = ctxOf(view); if (c.kind !== 'lesson') return false;
  const it = item(getState(), c.id!);
  return it.hints >= 3 || !!(it.lastRun && !it.lastRun.only) || !!(it.t0 && Date.now() - it.t0 >= 30 * 60000);
}

/* ---------- walkthrough parsing ---------- */
export type WalkStep = { say: string; code: string };
export function parseWalk(t: string): WalkStep[] {
  const out: WalkStep[] = []; const re = /STEP:\s*([\s\S]*?)```\w*\n([\s\S]*?)```/g; let m: RegExpExecArray | null;
  while ((m = re.exec(t))) out.push({ say: m[1].trim(), code: m[2].replace(/\n+$/, '') + '\n' });
  const tail = t.slice(t.lastIndexOf('```') + 3).trim();
  if (out.length && tail) out.push({ say: tail.replace(/^STEP:\s*/, ''), code: '' });
  return out;
}
export function splitBlock(code: string): WalkStep[] {
  const lines = code.replace(/\n+$/, '').split('\n'); const steps: WalkStep[] = []; let buf: string[] = [];
  lines.forEach((ln, k) => { buf.push(ln); const next = lines[k + 1];
    if (k === lines.length - 1 || buf.length >= 3 || (next !== undefined && !/:\s*$/.test(ln) && /^\S/.test(next))) { steps.push({ say: '', code: buf.join('\n') + '\n' }); buf = []; } });
  return steps.map((s, k) => ({ ...s, say: k === 0 ? 'Watch it build, a few lines at a time.' : k === steps.length - 1 ? 'Done. Now try writing it yourself without looking.' : '' }));
}

/* ---------- board bus: the active editor listens, the teacher panel sends ---------- */
type BoardFn = (steps: WalkStep[], title: string) => void;
let boardFn: BoardFn | null = null;
export function registerBoard(f: BoardFn | null) { boardFn = f; }
export function playOnBoard(steps: WalkStep[], title: string) { if (boardFn) { boardFn(steps, title); return true; } return false; }
export const hasBoard = () => !!boardFn;
