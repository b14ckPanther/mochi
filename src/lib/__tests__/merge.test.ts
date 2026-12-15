import { describe, expect, it } from 'vitest';
import { forAccount, mergeProgress } from '../merge';
import type { ItemState, State } from '../store';

const blank = (): ItemState => ({ stage: 0, hints: 0, code: null, approach: '', explain: '', t0: null, snooze: 0, quiz: null, best: null, lastRun: null });
const base = (): State => ({
  view: 'start', items: {}, chats: {}, notes: [], lc: {}, mocks: [], mock: null,
  free: { problem: '', approach: '', code: '', out: '' }, model: 'm', pets: 0, profile: '', roam: false,
  review: {}, ach: [], streak: 0, streakBest: 0, fullSubmits: 0, perfectNoHint: 0, lastSeen: 0, lastLevel: 1,
});

describe('mergeProgress', () => {
  it('keeps a solved problem solved even when the other copy is newer', () => {
    const a = base(); a.items.p1 = { ...blank(), best: { pass: 11, total: 11 }, code: 'solved', stage: 4 };
    const b = base(); b.items.p1 = { ...blank(), best: { pass: 3, total: 11 }, code: 'draft', stage: 2 };
    const m = mergeProgress(a, b, 1, 2);
    expect(m.items.p1.best).toEqual({ pass: 11, total: 11 });
    expect(m.items.p1.code).toBe('solved');
  });

  it('joins problems that only one copy has', () => {
    const a = base(); a.items.p1 = { ...blank(), stage: 1 };
    const b = base(); b.items.p2 = { ...blank(), stage: 3 };
    expect(Object.keys(mergeProgress(a, b, 1, 2).items).sort()).toEqual(['p1', 'p2']);
  });

  it('keeps the furthest stage and a written explanation from either side', () => {
    const a = base(); a.items.p1 = { ...blank(), stage: 4, explain: '' , best: { pass: 5, total: 11 } };
    const b = base(); b.items.p1 = { ...blank(), stage: 1, explain: 'O(n)', best: { pass: 2, total: 11 } };
    const m = mergeProgress(a, b, 1, 2).items.p1;
    expect(m.stage).toBe(4);
    expect(m.explain).toBe('O(n)');
  });

  it('takes the higher counters and joins achievements and mocks without duplicates', () => {
    const a = base(); a.fullSubmits = 5; a.ach = ['x', 'y']; a.mocks = [{ date: 'd1', names: 'n', score: '2/2', min: 30 }];
    const b = base(); b.fullSubmits = 2; b.ach = ['y', 'z']; b.mocks = [{ date: 'd1', names: 'n', score: '2/2', min: 30 }, { date: 'd2', names: 'n', score: '1/2', min: 40 }];
    const m = mergeProgress(a, b, 1, 2);
    expect(m.fullSubmits).toBe(5);
    expect(m.ach.sort()).toEqual(['x', 'y', 'z']);
    expect(m.mocks).toHaveLength(2);
  });

  it('lets the newer copy decide settings like the open page', () => {
    const a = base(); a.view = 'old';
    const b = base(); b.view = 'new';
    expect(mergeProgress(a, b, 1, 2).view).toBe('new');
    expect(mergeProgress(a, b, 3, 2).view).toBe('old');
  });

  it('prefers Solved for practice problems', () => {
    const a = base(); a.lc.q = { s: 'Solved', n: '' };
    const b = base(); b.lc.q = { s: 'Tried', n: 'note' };
    expect(mergeProgress(a, b, 1, 2).lc.q.s).toBe('Solved');
  });

  it('does not send chats to the account', () => {
    const s = base(); s.chats.p1 = [{ role: 'user', content: 'hi' }];
    expect('chats' in forAccount(s)).toBe(false);
  });
});
