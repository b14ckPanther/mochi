import { describe, expect, it } from 'vitest';
import { LIMIT_MS, score, summary, type TestRow } from '../python';

const row = (p: Partial<TestRow>): TestRow => ({ i: 0, sample: true, ok: true, ms: 5, err: null, input: '[1]', exp: '1', got: '1', big: false, ...p });

describe('score', () => {
  it('counts only correct answers inside the time limit', () => {
    const r = [row({}), row({ i: 1, ok: false, got: '2' }), row({ i: 2, ms: LIMIT_MS + 1, big: true })];
    expect(score(r)).toEqual({ pass: 1, total: 3 });
  });
  it('treats a timeout or a crash as zero', () => {
    expect(score({ timeout: true })).toEqual({ pass: 0, total: 1 });
    expect(score({ error: 'SyntaxError' })).toEqual({ pass: 0, total: 1 });
  });
});

describe('summary', () => {
  it('tells the teacher which test failed and why', () => {
    const s = summary([row({}), row({ i: 1, sample: false, ok: false, input: '[2,3]', exp: '5', got: '6' })]);
    expect(s).toContain('1/2 tests passed');
    expect(s).toContain('hidden test 2: wrong answer | input [2,3] | expected 5 | got 6');
  });
  it('calls out slow code on the large input', () => {
    expect(summary({ timeout: true })).toMatch(/TIME LIMIT EXCEEDED/);
    expect(summary([row({ ms: LIMIT_MS + 500, big: true, sample: false })])).toContain('correct but too slow');
  });
  it('handles code that has not run', () => {
    expect(summary(null)).toBe('not run yet');
  });
});
