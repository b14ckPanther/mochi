'use client';
import { useSyncExternalStore } from 'react';
import { changedAt, getState, replaceState, subscribeStore, type State } from './store';
import { forAccount, mergeProgress } from './merge';

/*
 * Keeps a signed-in learner's progress in their account. On sign-in the account's copy and this
 * browser's are merged (nothing earned is lost), then every change is saved a moment later.
 */

export type SyncStatus = 'off' | 'syncing' | 'saved' | 'error';
let status: SyncStatus = 'off';
const subs = new Set<() => void>();
function set(s: SyncStatus) { status = s; subs.forEach((f) => f()); }
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => status, () => 'off');
}

type Saved = { data: Partial<State>; savedAt: number } | null;

const hasProgress = (s: Partial<State>) =>
  Object.keys(s.items ?? {}).length > 0 || (s.mocks ?? []).length > 0 || Object.keys(s.lc ?? {}).length > 0;

async function pull(): Promise<Saved> {
  const r = await fetch('/api/progress', { cache: 'no-store' });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

async function push(keepalive = false): Promise<'saved' | 'server'> {
  const r = await fetch('/api/progress', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ data: forAccount(getState()), savedAt: changedAt() || Date.now() }),
    keepalive,
  });
  if (!r.ok) throw new Error(String(r.status));
  const j = await r.json();
  return j.kept === 'server' ? 'server' : 'saved';
}

/** bring the account's copy in, merged with this browser's */
async function mergeIn(): Promise<void> {
  const saved = await pull();
  const local = getState();
  if (!saved) return;
  if (!hasProgress(local)) {
    replaceState(saved.data, saved.savedAt);
    return;
  }
  const merged = mergeProgress(local, { ...local, ...saved.data, chats: local.chats } as State, changedAt(), saved.savedAt);
  replaceState(merged, Date.now());
}

/** start syncing for this signed-in user; returns a stop function */
export function startSync(): () => void {
  let timer = 0;
  let stopped = false;
  let busy = Promise.resolve();
  const run = (job: () => Promise<void>) => { busy = busy.then(job).catch(() => set('error')); return busy; };

  const save = () => run(async () => {
    if (stopped) return;
    set('syncing');
    // another device saved newer work since: take it in, then save the merge
    if ((await push()) === 'server') { await mergeIn(); await push(); }
    set('saved');
  });

  set('syncing');
  run(async () => {
    await mergeIn();
    await push();
    set('saved');
  });

  const onChange = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(save, 1500);
  };
  const hide = () => { if (document.visibilityState === 'hidden' && timer) { window.clearTimeout(timer); timer = 0; push(true).catch(() => {}); } };
  const unsub = subscribeStore(onChange);
  document.addEventListener('visibilitychange', hide);
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    unsub();
    document.removeEventListener('visibilitychange', hide);
    set('off');
  };
}

