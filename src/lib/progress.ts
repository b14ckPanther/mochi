'use client';
import { DRILLS, LESSONS } from './content';
import { emit } from './events';
import { getState, item, passed, setState, xpOf } from './store';
import { newAchievements, type AchState } from '@/components/hud/Achievements';
import { play } from './sfx';

const ids = () => [LESSONS.map((l: { id: string }) => l.id), DRILLS.map((d: { id: string }) => d.id)] as const;
export const levelNow = () => xpOf(getState(), ...ids()).level;

/** Call after anything that can change progress. Fires XP, level-up and achievement moments. */
export function afterProgress(xpGain = 0, reason = '') {
  const s = getState();
  if (xpGain > 0) { emit({ type: 'xp', amount: xpGain, reason }); play('xp'); }
  const lvl = levelNow();
  if (lvl > s.lastLevel) { setState((x) => { x.lastLevel = lvl; }); setTimeout(() => { emit({ type: 'levelUp', level: lvl }); play('levelUp'); }, 2100); }
  const a: AchState = {
    drillsPassed: DRILLS.filter((d: { id: string }) => passed(item(s, 'd_' + d.id))).length,
    lessonsPassed: LESSONS.filter((l: { id: string }) => passed(item(s, l.id))).length,
    mocks: s.mocks.length, pets: s.pets,
    hintsTotal: LESSONS.reduce((n: number, l: { id: string }) => n + item(s, l.id).hints, 0),
    fullSubmits: s.fullSubmits, perfectNoHint: s.perfectNoHint, level: lvl, streakBest: s.streakBest,
    lateNight: new Date().getHours() >= 23 || new Date().getHours() < 4,
    returnedAfterBreak: s.lastSeen > 0 && Date.now() - s.lastSeen > 20 * 3600e3,
  };
  const fresh = newAchievements(a, s.ach);
  if (fresh.length) {
    setState((x) => { x.ach = [...x.ach, ...fresh.map((f) => f.id)]; });
    fresh.forEach((f, i) => setTimeout(() => { emit({ type: 'achievement', id: f.id, title: f.title, detail: f.detail }); play('card'); }, 900 + i * 1200));
  }
}

/** Record the result of a full submit. */
export function recordSubmit(stateId: string, allPass: boolean, title: string, tests: number, isLesson: boolean) {
  const before = item(getState(), stateId);
  const firstPass = allPass && !passed(before);
  setState((x) => {
    x.fullSubmits += 1;
    x.streak = allPass ? x.streak + 1 : 0; x.streakBest = Math.max(x.streakBest, x.streak);
    if (firstPass && isLesson && before.hints === 0) x.perfectNoHint += 1;
  });
  const st = getState().streak;
  if (allPass && st >= 2) emit({ type: 'streak', count: st });
  if (allPass) emit({ type: 'allPass', title, tests });
  afterProgress(firstPass ? (isLesson ? 100 : 20) : 0, firstPass ? title : '');
}
