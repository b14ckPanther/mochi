import { describe, expect, it } from 'vitest';
import { drillPct, lessonPct } from '../course';
import { nextDue } from '../cards';
import type { ItemState } from '../store';

const it0 = (p: Partial<ItemState>): ItemState => ({ stage: 0, hints: 0, code: null, approach: '', explain: '', t0: null, snooze: 0, quiz: null, best: null, lastRun: null, ...p } as ItemState);

describe('lesson progress', () => {
  it('is zero for an untouched lesson and full only when every test passes', () => {
    expect(lessonPct(it0({}))).toBe(0);
    expect(lessonPct(it0({ stage: 5, best: { pass: 12, total: 12 } }))).toBe(1);
  });
  it('never reports 100% before the tests pass', () => {
    expect(lessonPct(it0({ stage: 5, best: { pass: 11, total: 12 } }))).toBeLessThan(1);
  });
  it('weights tests above reading', () => {
    const reading = lessonPct(it0({ stage: 5 }));
    const tests = lessonPct(it0({ best: { pass: 12, total: 12 }, stage: 0 }));
    expect(reading).toBeCloseTo(0.4);
    expect(tests).toBe(1);
  });
});

describe('drill progress', () => {
  it('caps partial credit below a pass', () => {
    expect(drillPct(it0({ best: { pass: 9, total: 10 } }))).toBeLessThanOrEqual(0.9);
    expect(drillPct(it0({ best: { pass: 10, total: 10 } }))).toBe(1);
  });
});

describe('pattern cards', () => {
  const DAY = 24 * 60 * 60 * 1000;
  it('spaces reviews further apart as a card climbs boxes', () => {
    const gaps = [1, 2, 3, 4, 5].map((b) => (nextDue(b, 0)) / DAY);
    expect(gaps).toEqual([...gaps].sort((a, b) => a - b));
    expect(new Set(gaps).size).toBe(5);
  });
  it('clamps boxes outside 1 to 5', () => {
    expect(nextDue(0, 0)).toBe(nextDue(1, 0));
    expect(nextDue(9, 0)).toBe(nextDue(5, 0));
  });
});
