/**
 * What the page and the 3D stage tell each other, kept outside React so that scrolling and the
 * frame loop never cause a render. The page writes the scroll, the stage writes where Mochi's
 * light is on screen; each reads the other's half once a frame.
 */
import type { TeacherMood } from '../teacher/sparkBrain';
import type { Layout } from './film';

export type Deed = 'pet' | 'poke' | 'drag' | 'sleep';

export const lp = {
  // ---- written by the page
  /** screens of scroll into the film, eased */
  s: 0,
  /** sections past the film, eased: 1 the rail, 2 the lessons, 3 the rest, 4 the maker, 5 the end */
  after: 0,
  reduced: false,
  layout: 'desk' as Layout,
  /** pointer in the window, -1..1, and when it last moved */
  px: 0,
  py: 0,
  moved: -1e9,
  /** the visitor tucked Mochi in, or left it alone long enough */
  asleep: false,
  level: 3,
  /**
   * The backflip in the maker section. The page sets `at` (performance.now()) to ask for one; the
   * stage plays it and writes back `tau` (0..1 while it runs, -1 otherwise), `bullet` (0..1, how
   * frozen time is at the top), `paint` (0..1, how much of the name the sprout has drawn) and
   * `landed` (when it touched down).
   */
  flip: { at: 0, tau: -1, bullet: 0, paint: 0, landed: 0 },
  /** when the visitor pressed a way into the app (performance.now()), or 0 */
  exit: 0,

  // ---- written by the stage
  ready: false,
  /** the cold open, 0 dark to 1 done */
  intro: 0,
  /** how much of the room's light is up, 0..1 */
  lights: 0,
  /** the sprout on screen, in CSS pixels, and how bright it burns */
  starX: 0,
  starY: 0,
  glow: 0,
  snoring: false,
  /** the ground under Mochi on screen, in CSS pixels, and how many pixels one unit of it is */
  footX: 0,
  footY: 0,
  unit: 100,

  // ---- the things a visitor has done to Mochi
  did: { pet: false, poke: 0, drag: false, sleep: false },
  listeners: new Set<() => void>(),
};

export function deed(kind: Deed): void {
  if (kind === 'poke') lp.did.poke += 1;
  else lp.did[kind] = true;
  lp.listeners.forEach((fn) => fn());
}

export function resetStore(): void {
  lp.s = 0;
  lp.after = 0;
  lp.ready = false;
  lp.intro = 0;
  lp.lights = 0;
  lp.glow = 0;
  lp.asleep = false;
  lp.snoring = false;
  lp.level = 3;
  lp.exit = 0;
  lp.flip = { at: 0, tau: -1, bullet: 0, paint: 0, landed: 0 };
  lp.did = { pet: false, poke: 0, drag: false, sleep: false };
}
