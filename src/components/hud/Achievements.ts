export type AchState = {
  drillsPassed: number;
  lessonsPassed: number;
  mocks: number;
  pets: number;
  hintsTotal: number;
  fullSubmits: number;
  perfectNoHint: number;
  level: number;
  streakBest: number;
  lateNight: boolean;
  returnedAfterBreak: boolean;
};

type Def = { id: string; title: string; detail: string; test: (s: AchState) => boolean };

export const ACHIEVEMENTS: Def[] = [
  { id: 'off-by-none', title: 'Off by none', detail: 'First drill passed. Not one fence post out of place.', test: (s) => s.drillsPassed >= 1 },
  { id: 'o1-friend', title: 'O(1) friend', detail: 'Ten drills passed. Constant-time confidence.', test: (s) => s.drillsPassed >= 10 },
  { id: 'runs-on-my-machine', title: 'It runs on my machine', detail: 'First lesson passed. Now it runs on the grader too.', test: (s) => s.lessonsPassed >= 1 },
  { id: 'dress-rehearsal', title: 'Dress rehearsal', detail: 'First mock finished. The real one will feel quieter.', test: (s) => s.mocks >= 1 },
  { id: 'timeboxed', title: 'Timeboxed', detail: 'Three mocks done. The clock is just another teammate.', test: (s) => s.mocks >= 3 },
  { id: 'spark-approves', title: 'Mochi approves', detail: 'Petted the teacher 20 times. Mochi approves.', test: (s) => s.pets >= 20 },
  { id: 'unassisted', title: 'Unassisted', detail: 'Passed without a single hint.', test: (s) => s.perfectNoHint >= 1 },
  { id: 'duck-retired', title: 'Rubber duck retired', detail: 'Five clean solves with no hints. The duck can rest.', test: (s) => s.perfectNoHint >= 5 },
  { id: 'asked-nicely', title: 'Asked nicely', detail: 'Ten hints used. Asking is a skill, not a defeat.', test: (s) => s.hintsTotal >= 10 },
  { id: 'ship-it', title: 'Ship it', detail: 'First full submit. Merged, deployed, no rollback.', test: (s) => s.fullSubmits >= 1 },
  { id: 'level-headed', title: 'Level headed', detail: 'Reached level 5. Calm, steady, compiling.', test: (s) => s.level >= 5 },
  { id: 'zero-flakes', title: 'Zero flakes', detail: 'Five passes in a row. Not a flaky test in sight.', test: (s) => s.streakBest >= 5 },
  { id: 'night-owl', title: 'Night owl', detail: 'Solving after midnight. The bugs are asleep too.', test: (s) => s.lateNight },
  { id: 'came-back', title: "Came back. That's the whole trick.", detail: 'Returned after a break. Consistency beats intensity.', test: (s) => s.returnedAfterBreak },
];

export function newAchievements(
  s: AchState,
  unlocked: string[],
): { id: string; title: string; detail: string }[] {
  return ACHIEVEMENTS.filter((a) => !unlocked.includes(a.id) && a.test(s)).map(({ id, title, detail }) => ({ id, title, detail }));
}
