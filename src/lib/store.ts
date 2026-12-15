'use client';
import { useSyncExternalStore } from 'react';

export type ItemState = {
  stage: number; hints: number; code: string | null; approach: string; explain: string;
  /** the same problem answered in JavaScript, kept apart from the Python answer */
  codeJs?: string | null;
  t0: number | null; snooze: number; quiz: number | null;
  best: { pass: number; total: number } | null;
  lastRun: { only: boolean; text: string; pass: number; total: number } | null;
};
export type ChatMsg = { role: 'user' | 'assistant'; content: string; show?: string };
export type State = {
  view: string; items: Record<string, ItemState>; chats: Record<string, ChatMsg[]>; notes: string[];
  lc: Record<string, { s: string; n: string }>; mocks: { date: string; names: string; score: string; min: number }[];
  mock: null | { ids: string[]; t0: number; code: Record<string, string>; res: Record<string, { pass: number; total: number }>; cur: number };
  free: { problem: string; approach: string; code: string; out: string };
  model: string; pets: number; profile: string; roam: boolean;
  /** the language the learner answers in */
  lang?: 'python' | 'javascript';
  review: Record<string, { box: number; due: number }>; ach: string[]; streak: number; streakBest: number; fullSubmits: number; perfectNoHint: number; lastSeen: number; lastLevel: number;
};
const KEY = 'oa-tutor-v1';
const blankItem = (): ItemState => ({ stage: 0, hints: 0, code: null, approach: '', explain: '', t0: null, snooze: 0, quiz: null, best: null, lastRun: null });
const initial: State = {
  view: 'start', items: {}, chats: {}, notes: [], lc: {}, mocks: [], mock: null,
  free: { problem: '', approach: '', code: '# write your solution, then call it and print the result\n', out: '' },
  model: 'claude-opus-5-5', pets: 0, profile: '', roam: false,
  review: {}, ach: [], streak: 0, streakBest: 0, fullSubmits: 0, perfectNoHint: 0, lastSeen: 0, lastLevel: 1,
};
let state: State = initial;
let loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) state = { ...initial, ...s }; } catch {}
}
export function getState() { load(); return state; }
/** when this browser's copy last changed, so two copies can tell which is newer */
const AT = KEY + '-at';
export function changedAt(): number { try { return Number(localStorage.getItem(AT)) || 0; } catch { return 0; } }
function write(at: number) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); localStorage.setItem(AT, String(at)); } catch {}
  subs.forEach((s) => s());
}
export function setState(f: (s: State) => void) {
  load();
  const next = structuredClone(state); f(next); state = next;
  write(Date.now());
}
/** swap in a whole copy (the account's, merged with this one); chats on this device are kept */
export function replaceState(next: Partial<State>, at: number) {
  load();
  state = { ...initial, ...next, chats: state.chats };
  write(at);
}
const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
export const subscribeStore = subscribe;
export function useAppState(): State {
  return useSyncExternalStore(subscribe, getState, () => initial);
}
export function item(s: State, id: string): ItemState { return s.items[id] || blankItem(); }
export function updItem(id: string, f: (i: ItemState) => void) { setState((s) => { const it = s.items[id] || blankItem(); f(it); s.items[id] = it; }); }
export const passed = (i: ItemState) => !!(i.best && i.best.pass === i.best.total);

/* ---------- XP: computed from progress, never stored ---------- */
export function xpOf(s: State, lessonIds: string[], drillIds: string[]) {
  let xp = 0;
  drillIds.forEach((d) => { if (passed(item(s, 'd_' + d))) xp += 20; });
  lessonIds.forEach((l) => { const it = item(s, l); if (passed(it)) xp += 100; else if (it.best) xp += 20; if (it.stage >= 4) xp += 15; if (it.explain.trim()) xp += 10; });
  Object.values(s.lc).forEach((v) => { if (v.s === 'Solved') xp += 30; });
  xp += s.mocks.length * 150 + Math.min(s.pets, 20);
  const level = Math.min(10, 1 + Math.floor(xp / 160));
  return { xp, level, into: xp % 160, need: 160 };
}
