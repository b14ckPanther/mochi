import type { ItemState, State } from './store';

/*
 * Two copies of a learner's progress (this browser's and the account's) become one.
 * Nothing earned is ever lost: a solved problem stays solved, counters keep the higher number,
 * and lists are joined. Where there is no "better", like which page is open, the newer copy wins.
 */

/** how far a problem got: solved first, then most tests passed, then the furthest lesson stage */
function rank(i: ItemState): number {
  const best = i.best ? (i.best.pass === i.best.total ? 1e6 : 0) + i.best.pass * 100 : 0;
  return best + i.stage * 10 + (i.explain.trim() ? 1 : 0);
}

function betterItem(a: ItemState, b: ItemState): ItemState {
  const [win, lose] = rank(b) > rank(a) ? [b, a] : [a, b];
  return {
    ...win,
    stage: Math.max(a.stage, b.stage),
    explain: win.explain.trim() ? win.explain : lose.explain,
    approach: win.approach.trim() ? win.approach : lose.approach,
    code: win.code ?? lose.code,
    codeJs: win.codeJs ?? lose.codeJs ?? null,
  };
}

const lcRank = (s: string) => (s === 'Solved' ? 2 : s ? 1 : 0);

export function mergeProgress(a: State, b: State, aAt: number, bAt: number): State {
  const newer = bAt > aAt ? b : a;
  const out: State = structuredClone(newer);

  out.items = { ...a.items };
  for (const [id, it] of Object.entries(b.items)) out.items[id] = out.items[id] ? betterItem(out.items[id], it) : it;

  out.lc = { ...a.lc };
  for (const [id, v] of Object.entries(b.lc)) if (!out.lc[id] || lcRank(v.s) > lcRank(out.lc[id].s)) out.lc[id] = v;

  const seen = new Set<string>();
  out.mocks = [...a.mocks, ...b.mocks].filter((m) => {
    const k = `${m.date}|${m.names}|${m.score}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  out.review = { ...a.review };
  for (const [id, r] of Object.entries(b.review)) if (!out.review[id] || r.box > out.review[id].box) out.review[id] = r;

  out.notes = [...new Set([...a.notes, ...b.notes])];
  out.ach = [...new Set([...a.ach, ...b.ach])];
  out.streakBest = Math.max(a.streakBest, b.streakBest);
  out.fullSubmits = Math.max(a.fullSubmits, b.fullSubmits);
  out.perfectNoHint = Math.max(a.perfectNoHint, b.perfectNoHint);
  out.pets = Math.max(a.pets, b.pets);
  out.lastLevel = Math.max(a.lastLevel, b.lastLevel);
  out.lastSeen = Math.max(a.lastSeen, b.lastSeen);
  // the current streak belongs to whichever copy was used last
  out.streak = (a.lastSeen >= b.lastSeen ? a : b).streak;
  return out;
}

/** the part worth keeping in the account: chats stay on the device that had them */
export function forAccount(s: State): Omit<State, 'chats'> {
  const { chats: _chats, ...rest } = s;
  return rest;
}
