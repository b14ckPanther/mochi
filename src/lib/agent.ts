'use client';
import { claudeHeaders } from './ownkey-client';
import { useSyncExternalStore } from 'react';
import type { EditorHandle } from '@/components/CodeEditor';
import { setState, getState } from './store';
import { holdMood, limitMessage, react, refreshAllowance, sleepBlockers, type Mood } from './teacher';
import { contextFor } from './teacher';
import { play } from './sfx';

/* ---------- bridge: the active workbench registers its editor + test runner ---------- */
export type Bridge = { view: string; editor: () => EditorHandle | null; run: (samplesOnly: boolean) => Promise<string> };
let bridge: Bridge | null = null;
export const getBridge = () => bridge;
export function registerBridge(b: Bridge | null) { bridge = b; if (!b) stopWatching(); }

/* ---------- session state ---------- */
export type FeedItem =
  | { kind: 'say'; text: string }
  | { kind: 'act'; text: string }
  | { kind: 'draw'; code: string; title: string }
  | { kind: 'me'; text: string }
  | { kind: 'turn'; task: string; minutes?: number };
type Block = { type: string; [k: string]: unknown };
type Msg = { role: 'user' | 'assistant'; content: string | Block[] };
/** solved: the code passed the full hidden suite, so Mochi wraps up and hands out no more tasks */
type Session = { id: number; view: string; mode: 'guide' | 'solve'; msgs: Msg[]; feed: FeedItem[]; busy: boolean; waiting: boolean; error: string | null; solved: boolean; draws: number };
let session: Session | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const set = (p: Partial<Session>) => { if (session) { session = { ...session, ...p }; emit(); } };
const push = (f: FeedItem) => { if (session) { session = { ...session, feed: [...session.feed, f] }; emit(); } };
export const useSession = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => session, () => null);

const numbered = (code: string) => code.split('\n').map((l, i) => `${String(i + 1).padStart(3)}| ${l}`).join('\n');
function snapshot() {
  const code = bridge?.editor()?.getValue() ?? '';
  return `Current code (${code.split('\n').length} lines):\n${numbered(code)}`;
}
function ctxBlock(extra: string) {
  return `<context>\n${contextFor(session!.view)}\n\n${snapshot()}\n</context>\n\nMode: ${session!.mode.toUpperCase()}.\n${extra}`;
}

/** Line Mochi should hover over after pointing, read by the roaming Mochi. */
export const sparkFocus: { line: number; until: number } = { line: 0, until: 0 };

/* ---------- running tools in the browser ---------- */
async function runTool(name: string, input: Record<string, unknown>): Promise<{ text: string; stop?: boolean }> {
  const ed = bridge?.editor();
  const code = () => snapshot();
  switch (name) {
    case 'say': { push({ kind: 'say', text: String(input.text || '').replace(/^\s*\[mood:\w+\]\s*/, '') }); react((input.mood as Mood) || 'talking', 5000); return { text: 'said' }; }
    case 'point': { const lines = (input.lines as number[]) || []; ed?.agentMark(lines, String(input.note || '')); holdMood('pointing'); if (lines.length) { sparkFocus.line = Math.min(...lines); sparkFocus.until = Date.now() + 6000; } push({ kind: 'act', text: `Pointed at line${lines.length > 1 ? 's' : ''} ${lines.join(', ')}` }); return { text: 'highlighted' }; }
    case 'draw': { const c = String(input.mermaid || '').trim(); if (!c) return { text: 'nothing to draw' };
      // drawings are rare: one per turn, a few per session, none once it's solved
      const no = session?.solved ? 'the problem is already solved' : drewThisTurn ? 'you already drew this turn' : (session?.draws ?? 0) >= MAX_DRAWS ? `you already drew ${MAX_DRAWS} times this session` : '';
      if (no) return { text: `Not drawn: ${no}. Say it in words instead.` };
      drewThisTurn = true; set({ draws: (session?.draws ?? 0) + 1 });
      push({ kind: 'draw', code: c, title: String(input.title || '') }); holdMood('pointing'); await new Promise((r) => setTimeout(r, 1200)); return { text: 'drawn. The learner can see it in the panel.' }; }
    case 'clear_marks': { ed?.agentClearMarks(); return { text: 'cleared' }; }
    case 'write': { if (!ed) return { text: 'no editor' }; const at = Number(input.before_line) || 1; const c = String(input.code || '');
      push({ kind: 'act', text: `Typing ${c.split('\n').length} line${c.split('\n').length > 1 ? 's' : ''} at line ${at}` }); holdMood('pointing');
      await ed.agentInsert(at, c); return { text: 'done.\n' + code() }; }
    case 'replace_lines': { if (!ed) return { text: 'no editor' }; const a = Number(input.start_line), b = Number(input.end_line);
      push({ kind: 'act', text: `Rewriting line${a === b ? '' : 's'} ${a}${a === b ? '' : '–' + b}` }); holdMood('pointing');
      ed.agentDelete(a, b); await ed.agentInsert(a, String(input.code || '')); return { text: 'done.\n' + code() }; }
    case 'delete_lines': { if (!ed) return { text: 'no editor' }; ed.agentDelete(Number(input.start_line), Number(input.end_line)); push({ kind: 'act', text: `Deleted lines ${input.start_line}–${input.end_line}` }); return { text: 'done.\n' + code() }; }
    case 'run_tests': { if (!bridge) return { text: 'no tests here' }; const only = !!input.samples_only; push({ kind: 'act', text: only ? 'Running the samples' : 'Running all tests' }); holdMood('thinking');
      const r = await bridge.run(only); push({ kind: 'act', text: r.split('\n')[0] });
      return { text: session?.solved && !only ? r + '\n' + SOLVED_NOTE : r }; }
    case 'your_turn': {
      // once it's solved there is nothing left to hand out: the task is dropped, not shown
      if (session?.solved) return { text: 'The problem is solved, so no task was shown. Say anything else with say.', stop: true };
      push({ kind: 'turn', task: String(input.task || ''), minutes: input.minutes as number | undefined }); react('encourage', 3000); return { text: 'waiting for the learner', stop: true }; }
    case 'stay_quiet': return { text: 'ok', stop: true };
  }
  return { text: 'unknown tool' };
}

/* ---------- the loop ---------- */
const MAX_DRAWS = 3;
let drewThisTurn = false;
const SOLVED_NOTE = 'ALL TESTS PASSED. The problem is fully solved. Wrap up now: one or two warm sentences of well done (you may name the complexity in a few words, and invite them to say it in the "Say it like in the interview" box). Then call stay_quiet. Do not call your_turn, do not draw, and give no new task.';
let nextId = 1;
const queued: string[] = [];
sleepBlockers.push(() => !!session?.busy);
const alive = (id: number) => session !== null && session.id === id;
async function turn(userText: string) {
  if (!session) return;
  // the learner spoke while Mochi was working: answer right after this turn instead of dropping it
  if (session.busy) { if (!userText.startsWith('OBSERVATION')) queued.push(userText); return; }
  const s0 = session; const sid = s0.id;
  if (s0.msgs.length > 46) { s0.msgs.length = 0; s0.msgs.push({ role: 'user', content: ctxBlock('We are continuing a live session that was getting long. Pick up from the current code. ' + userText) }); }
  else s0.msgs.push({ role: 'user', content: ctxBlock(userText) });
  set({ busy: true, waiting: false, error: null }); holdMood('thinking'); drewThisTurn = false;
  // the first call of the turn spends one message and hands back a pass for the rest of the turn
  let pass: string | undefined;
  for (let i = 0; i < 14 && alive(sid); i++) {
    let res: { content?: Block[]; stop_reason?: string; error?: string; plan?: string; pass?: string };
    try {
      const r = await fetch('/api/agent', { method: 'POST', headers: claudeHeaders(), body: JSON.stringify({ messages: s0.msgs, model: getState().model, pass }) });
      res = await r.json();
      if (r.status === 429 && (res.error === 'LIMIT' || res.error === 'BUSY_TODAY')) res = { error: limitMessage(res) };
      if (res.pass) pass = res.pass;
    } catch (e) { res = { error: String(e) }; }
    if (!alive(sid)) return;
    if (res.error || !res.content) {
      s0.msgs.pop();
      set({ busy: false, waiting: true, error: /^(LIMIT_|BUSY_TODAY)/.test(res.error || '') ? res.error! : res.error === 'NO_KEY' ? 'Mochi is not connected. Add your API key to .env.local.' : res.error === 'ERR_KEY' ? 'Your Claude key was not accepted. Check it on the Your Claude key page.' : res.error === 'ERR_RATE' ? 'Too many requests. Try again in a few seconds.' : res.error === 'ERR_BUSY' ? 'The API is busy. Try again in a moment.' : 'Something went wrong: ' + res.error });
      react('sad', 2500); void refreshAllowance(); return;
    }
    s0.msgs.push({ role: 'assistant', content: res.content });
    // plain text only shows when there is no say call too, so the same words don't appear twice
    const says = res.content.some((b) => b.type === 'tool_use' && b.name === 'say');
    if (!says) for (const b of res.content) if (b.type === 'text' && String(b.text).trim()) push({ kind: 'say', text: String(b.text).replace(/^\s*\[mood:\w+\]\s*/, '') });
    const uses = res.content.filter((b) => b.type === 'tool_use');
    if (!uses.length) break;
    const results: Block[] = []; let stop = false;
    for (const u of uses) {
      if (!alive(sid)) return;
      const out = await runTool(String(u.name), (u.input as Record<string, unknown>) || {});
      results.push({ type: 'tool_result', tool_use_id: u.id as string, content: out.text });
      if (out.stop) stop = true;
    }
    s0.msgs.push({ role: 'user', content: results });
    if (stop) break;
  }
  void refreshAllowance();
  if (alive(sid)) { set({ busy: false, waiting: true }); lastAgentAt = Date.now(); baseline = bridge?.editor()?.getValue() ?? ''; }
  if (alive(sid) && queued.length) { const next = queued.splice(0).join('\n'); void turn(next); }
}

export function startSession(view: string, mode: 'guide' | 'solve') {
  session = { id: nextId++, view, mode, msgs: [], feed: [], busy: false, waiting: false, error: null, solved: false, draws: 0 };
  emit(); play('open'); startWatching();
  setState((x) => { x.roam = true; });
  turn(mode === 'guide'
    ? 'Start a GUIDE session. Greet me in one line, then begin.'
    : 'Start a SOLVE session: solve it in front of me, step by step, explaining how to deal with this kind of question.');
}
export function endSession() { queued.length = 0; session = null; stopWatching(); bridge?.editor()?.agentClearMarks(); emit(); play('close'); react('happy', 2500); }
export function sayToAgent(text: string) { if (!session) return false; push({ kind: 'me', text }); turn(`The learner says: ${text}`); return true; }
export function learnerDone() { push({ kind: 'me', text: 'Done. Check it.' }); turn("I've done the step. Check my code and tell me what's next."); }
export function learnerStuck() { push({ kind: 'me', text: "I'm stuck on this step." }); turn("I'm stuck on this step. Help me with a smaller hint, or show the line if I've already tried twice."); }
export function learnerShow() { push({ kind: 'me', text: 'Show me this step.' }); turn('Show me how to do this step: write it with a comment and explain it, then give me the next step.'); }

/* ---------- watching: idle, edits, test runs ---------- */
let watchT: ReturnType<typeof setInterval> | null = null;
let lastAgentAt = 0, lastEditAt = 0, baseline = '', lastSeen = '';
function startWatching() {
  stopWatching(); lastAgentAt = Date.now(); lastEditAt = Date.now(); baseline = lastSeen = bridge?.editor()?.getValue() ?? '';
  watchT = setInterval(() => {
    if (!session || session.busy || !session.waiting || session.solved || !bridge) return;
    const now = Date.now(); const cur = bridge.editor()?.getValue() ?? '';
    if (cur !== lastSeen) { lastSeen = cur; lastEditAt = now; return; }
    if (now - lastAgentAt < 40000) return;
    if (cur !== baseline && now - lastEditAt > 20000) { baseline = cur; turn('OBSERVATION: the learner edited their code and paused for 20 seconds. React only if useful.'); return; }
    if (cur === baseline && now - lastAgentAt > 120000) { lastAgentAt = now; turn('OBSERVATION: the learner has been idle for 2 minutes on this step. Check in briefly and push them, or offer a smaller step.'); }
  }, 2000);
}
function stopWatching() { if (watchT) clearInterval(watchT); watchT = null; }
/** A test run finished. byAgent: Mochi ran it with run_tests and reads the result itself. */
export function notifyRun(summary: string, samplesOnly: boolean, allPass = false, byAgent = false) {
  if (!session || (bridge && bridge.view !== session.view)) return;
  if (!samplesOnly && allPass && !session.solved) {
    // the full suite passed: Mochi wraps up once, then goes quiet
    set({ solved: true }); stopWatching();
    if (byAgent) return;
    const msg = `OBSERVATION: the learner ran all tests: ${summary}\n${SOLVED_NOTE}`;
    if (session.busy) queued.push(msg); else void turn(msg);
    return;
  }
  if (byAgent || session.busy || session.solved) return;
  turn(`OBSERVATION: the learner ran ${samplesOnly ? 'the samples' : 'all tests'}: ${summary}`);
}
