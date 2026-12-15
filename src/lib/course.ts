import { DRILLS, LC, LESSONS } from './content';
import { item, passed, type ItemState, type State } from './store';

type L = { id: string; n: number; title: string };
type D = { id: string; title: string };

/** 0..1 for one lesson: reading the stages is 40%, the tests are 60%. */
export function lessonPct(it: ItemState) {
  if (passed(it)) return 1;
  const tests = it.best ? it.best.pass / Math.max(1, it.best.total) : 0;
  return Math.min(0.99, Math.min(it.stage, 5) / 5 * 0.4 + tests * 0.6);
}
export function drillPct(it: ItemState) { return passed(it) ? 1 : it.best ? Math.min(0.9, it.best.pass / Math.max(1, it.best.total)) : 0; }

export function course(s: State) {
  const lessons = (LESSONS as L[]).map((l) => { const it = item(s, l.id); return { ...l, it, pct: lessonPct(it), done: passed(it) }; });
  const drills = (DRILLS as D[]).map((d) => { const it = item(s, 'd_' + d.id); return { ...d, it, pct: drillPct(it), done: passed(it) }; });
  const lc = (LC as [string, string, string, string, number][]).map(([title, slug, pattern, diff]) => ({ title, slug, pattern, diff, status: s.lc[slug]?.s || 'To do' }));
  const lcDone = lc.filter((x) => x.status === 'Solved').length;
  const mockDone = Math.min(2, s.mocks.length);
  const parts = [
    { key: 'refresh', label: 'Python refresh', got: drills.reduce((a, d) => a + d.pct, 0), of: drills.length, weight: 1 },
    { key: 'lessons', label: 'Lessons', got: lessons.reduce((a, l) => a + l.pct, 0), of: lessons.length, weight: 3 },
    { key: 'leetcode', label: 'LeetCode list', got: lcDone, of: lc.length, weight: 1 },
    { key: 'mock', label: 'Mock OAs', got: mockDone, of: 2, weight: 1 },
  ];
  const total = parts.reduce((a, p) => a + p.of * p.weight, 0);
  const pct = Math.round(parts.reduce((a, p) => a + p.got * p.weight, 0) / total * 100);
  const next = drills.find((d) => !d.done) ? { view: 'drill:' + drills.find((d) => !d.done)!.id, label: drills.find((d) => !d.done)!.title }
    : lessons.find((l) => !l.done) ? { view: lessons.find((l) => !l.done)!.id, label: lessons.find((l) => !l.done)!.title }
    : lcDone < lc.length ? { view: 'lc', label: 'LeetCode list' } : { view: 'mock', label: 'Mock OA' };
  return { pct, parts, lessons, drills, lc, lcDone, mockDone, next };
}
