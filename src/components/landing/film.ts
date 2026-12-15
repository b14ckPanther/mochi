/**
 * The landing page is one take. This file is its shot list: for a scroll position it says where the
 * camera is, where Mochi stands on the page it is reading, what has been typed and which tests have
 * run. Nothing here touches three.js or the DOM, so the same numbers drive both.
 *
 * Space: the "page" lies flat on the desk. x runs along a line of text, z runs down the page
 * (toward the viewer), y is up. One unit is about Mochi's body height.
 */
import type { TeacherMood } from '../teacher/sparkBrain';

export const FOV = 24;
const K = 2 * Math.tan((FOV * Math.PI) / 360);

// ------------------------------------------------------------------ the page on the desk

export const CW = 0.15; // one monospace cell
export const LH = 0.42; // line pitch
export const GUT = 4; // cells taken by the line number
export const COLS = 54;
export const SHEET_W = COLS * CW;
export const X0 = -SHEET_W / 2;
export const Z_PROB = 1.55;
export const PROB_H = 3.3;
export const Z_CODE = 5.55;
export const ROWS = 10;
export const Z_TESTS = Z_CODE + ROWS * LH + 0.8;
export const DOTS = 12;
export const dotX = (i: number) => (i < DOTS - 1 ? -3.45 + i * 0.5 : 2.45);
export const rowZ = (row: number) => Z_CODE + (row + 0.5) * LH;
/** z of the three statement lines of the problem, and of the phrase marked on each */
export const PROB_LINES = [Z_PROB + 1.22, Z_PROB + 1.74, Z_PROB + 2.26];

export type Who = 'you' | 'mochi';
export interface CodeLine {
  row: number;
  text: string;
  who: Who;
}

/** The first try: two loops. Correct, and far too slow for the large input. */
export const FIRST: CodeLine[] = [
  'def count_shipment_pairs(weights, m):',
  '    total = 0',
  '    for i in range(len(weights)):',
  '        for j in range(i + 1, len(weights)):',
  '            if (weights[i] + weights[j]) % m == 0:',
  '                total += 1',
  '    return total',
].map((text, row) => ({ row, text, who: 'you' as Who }));

/** The second pass: Mochi writes the plan as comments, the learner writes the code under them. */
export const SECOND: CodeLine[] = (
  [
    ['    # walk the list once. ask: who came before me?', 'mochi'],
    ['    seen = Counter()', 'you'],
    ['    total = 0', 'you'],
    ['    for w in weights:', 'you'],
    ['        r = w % m', 'you'],
    ['        # look for the match first, then sign in', 'mochi'],
    ['        total += seen[(m - r) % m]', 'you'],
    ['        seen[r] += 1', 'you'],
    ['    return total', 'you'],
  ] as [string, Who][]
).map(([text, who], i) => ({ row: i + 1, text, who }));

/** Every line that is ever on the page, one plane each: FIRST, then SECOND. */
export const PLANES: CodeLine[] = [...FIRST, ...SECOND];
const N1 = FIRST.length;

// ------------------------------------------------------------------ the timeline

/** Scroll is measured in screens from the top of the film. */
export const FILM_LEN = 8.9;
export const T = {
  rise: [0.1, 0.95],
  marks: [
    [1.28, 1.5],
    [1.58, 1.8],
    [1.88, 2.1],
  ],
  first: [2.5, 3.36],
  run1: [3.6, 4.18],
  clear: [4.52, 4.86],
  second: [4.94, 6.44],
  run2: [6.68, 7.08],
  portrait: [7.26, 7.7],
} as const;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
export const span = (s: number, a: number, b: number) => clamp((s - a) / (b - a));

// ------------------------------------------------------------------ typing

interface Script {
  lines: CodeLine[];
  indent: number[];
  start: number[];
  keys: number[];
  total: number;
}
const REST = 6; // a breath at the end of each line, in keystrokes
function script(lines: CodeLine[], from: number): Script {
  const part = lines.slice(from);
  const indent = part.map((l) => l.text.length - l.text.trimStart().length);
  const keys = part.map((l, i) => l.text.length - indent[i]);
  const start: number[] = [];
  let total = 0;
  keys.forEach((k) => {
    start.push(total);
    total += k + REST;
  });
  return { lines: part, indent, start, keys, total: total - REST };
}
const S1 = script(FIRST, 0);
const S2 = script(SECOND, 0);

export interface Caret {
  on: boolean;
  row: number;
  col: number;
  who: Who;
}

/** Fills `reveal` (characters shown per plane, from `offset`) and returns the caret. */
function type(sc: Script, u: number, reveal: number[], offset: number, caret: Caret): void {
  const k = clamp(u) * sc.total;
  for (let i = 0; i < sc.lines.length; i++) {
    const done = k - sc.start[i];
    const len = sc.lines[i].text.length;
    if (done <= 0) reveal[offset + i] = 0;
    else reveal[offset + i] = Math.min(len, sc.indent[i] + Math.floor(done));
    const last = i === sc.lines.length - 1;
    if (done > 0 && (done < sc.keys[i] + REST || last) && u > 0 && u < 1) {
      caret.on = true;
      caret.row = sc.lines[i].row;
      caret.col = Math.min(len, sc.indent[i] + Math.floor(done));
      caret.who = sc.lines[i].who;
    }
  }
  if (u > 0 && u < 1 && k <= 0.0001) {
    caret.on = true;
    caret.row = sc.lines[0].row;
    caret.col = sc.indent[0];
    caret.who = sc.lines[0].who;
  }
}

// ------------------------------------------------------------------ camera

export interface Shot {
  /** what the lens looks at, on the page */
  x: number;
  y: number;
  z: number;
  /** distance, tilt down and swing round, in degrees */
  d: number;
  pitch: number;
  yaw: number;
  /** where that point lands on screen, 0..1 */
  cx: number;
  cy: number;
}
export type Layout = 'desk' | 'phone';

const shot = (x: number, y: number, z: number, d: number, pitch: number, yaw: number, cx: number, cy: number): Shot => ({ x, y, z, d, pitch, yaw, cx, cy });
function mixShot(a: Shot, b: Shot, t: number, out: Shot): Shot {
  out.x = lerp(a.x, b.x, t);
  out.y = lerp(a.y, b.y, t);
  out.z = lerp(a.z, b.z, t);
  out.d = lerp(a.d, b.d, t);
  out.pitch = lerp(a.pitch, b.pitch, t);
  out.yaw = lerp(a.yaw, b.yaw, t);
  out.cx = lerp(a.cx, b.cx, t);
  out.cy = lerp(a.cy, b.cy, t);
  return out;
}

/** Distance at which `h` units fill `frac` of the screen's height, or `w` units that share of its width. */
const dH = (h: number, frac: number) => h / (frac * K);
const dW = (w: number, frac: number, aspect: number) => w / (frac * K * aspect);

const TALL = 1.5; // Mochi with its sprout
const MID = 0.72; // the middle of it
/** where Mochi ends the film and stays for the rest of the page */
export const REST_X = 3.5;
export const REST_Z = Z_TESTS + 0.05;

interface Keys {
  film: { s: number; shot: Shot }[];
  /** Mochi-centred framings after the film: portrait, rail, lessons, also, maker, end */
  after: Shot[];
  /** the cold open: the lens starts on the sprout */
  macro: Shot;
}
let cache: { layout: Layout; aspect: number; keys: Keys } | null = null;

/** On the cover Mochi sits on a letter of its own name; the page measures where that is. */
const cover = { cx: 0.5, cy: 0.78, h: 0.36 };
export function setCover(cx: number, feetY: number, tall: number): void {
  if (Math.abs(cx - cover.cx) + Math.abs(feetY - cover.cy) + Math.abs(tall - cover.h) < 0.0005) return;
  cover.cx = cx;
  cover.cy = feetY;
  cover.h = tall;
  cache = null;
}

/** On a phone the last scene stands Mochi just above the closing words; the page measures where they are. */
const end = { feet: 0.6 };
export function setEnd(feetY: number): void {
  if (Math.abs(feetY - end.feet) < 0.0005) return;
  end.feet = feetY;
  cache = null;
}

function keysFor(layout: Layout, aspect: number): Keys {
  if (cache && cache.layout === layout && Math.abs(cache.aspect - aspect) < 0.002) return cache.keys;
  let keys: Keys;
  if (layout === 'desk') {
    // copy sits in the left third, the page and Mochi take the rest
    const wide = dW(10.2, 0.655, aspect);
    const hero = shot(0, 0, 0, dH(TALL, cover.h), 5, 0, cover.cx, cover.cy);
    const portrait = shot(REST_X, MID, REST_Z, dH(TALL, 0.5), 6, 0, 0.69, 0.56);
    const X = -0.42; // the middle of the page with Mochi's margin
    const C = 0.665;
    keys = {
      macro: shot(0, 0, 0, 1.25, 3, -24, 0.5, 0.5),
      film: [
        { s: 0, shot: hero },
        { s: T.rise[0], shot: { ...hero, d: hero.d * 0.97 } },
        { s: T.rise[1], shot: shot(X, 0, 3.2, wide, 40, 9, C, 0.47) },
        { s: 2.2, shot: shot(X, 0, 3.5, wide * 0.95, 38, 4, C, 0.47) },
        { s: 2.56, shot: shot(X - 0.2, 0, 5.5, wide * 0.95, 41, 10, C, 0.5) },
        { s: T.first[1], shot: shot(X - 0.2, 0, 7.1, wide * 0.93, 43, 5, C, 0.5) },
        { s: 3.6, shot: shot(X + 0.62, 0, 7.6, wide * 1.06, 50, -3, C, 0.5) },
        { s: 4.42, shot: shot(X + 0.62, 0, 7.75, wide * 1.02, 49, -1, C, 0.5) },
        { s: 4.9, shot: shot(X - 0.2, 0, 6.2, wide * 0.95, 44, 10, C, 0.5) },
        { s: T.second[1], shot: shot(X - 0.2, 0, 8.3, wide * 0.93, 44, 3, C, 0.5) },
        { s: 6.66, shot: shot(X + 0.62, 0, 7.7, wide * 1.06, 50, -3, C, 0.5) },
        { s: T.portrait[0], shot: shot(X + 0.62, 0, 7.85, wide * 1.02, 48, 0, C, 0.5) },
        { s: T.portrait[1], shot: portrait },
        { s: FILM_LEN, shot: { ...portrait, d: portrait.d * 0.96 } },
      ],
      after: [
        portrait,
        shot(REST_X, MID, REST_Z, dH(TALL, 0.36), 4, 0, 0.5, 0.57),
        shot(REST_X, MID, REST_Z, dH(TALL, 0.34), 7, 10, 0.2, 0.56),
        shot(REST_X, MID, REST_Z, dH(TALL, 0.22), 9, 14, 0.12, 0.74),
        shot(REST_X, 0, REST_Z, dH(TALL, 0.2), 4, 0, 0.74, 0.88),
        shot(REST_X, MID, REST_Z, dH(TALL, 0.3), 5, 0, 0.5, 0.36),
      ],
    };
  } else {
    // the page fills the width in the upper part of the screen, copy reads underneath
    const wide = dW(10.7, 1, aspect) * 0.8;
    const hero = shot(0, 0, 0, dH(TALL, cover.h), 5, 0, cover.cx, cover.cy);
    const portrait = shot(REST_X, MID, REST_Z, dH(TALL, 0.27), 6, 0, 0.5, 0.25);
    const X = -0.66;
    keys = {
      macro: shot(0, 0, 0, 1.6, 3, -24, 0.5, 0.45),
      film: [
        { s: 0, shot: hero },
        { s: T.rise[0], shot: { ...hero, d: hero.d * 0.97 } },
        { s: T.rise[1], shot: shot(X, 0, 3.3, wide, 54, 6, 0.5, 0.35) },
        { s: 2.2, shot: shot(X, 0, 3.6, wide * 0.96, 52, 3, 0.5, 0.35) },
        { s: 2.56, shot: shot(X, 0, 5.6, wide, 56, 8, 0.5, 0.35) },
        { s: T.first[1], shot: shot(X, 0, 6.9, wide, 56, 4, 0.5, 0.35) },
        { s: 3.6, shot: shot(X + 0.62, 0, 8.0, wide * 1.04, 60, -2, 0.5, 0.35) },
        { s: 4.42, shot: shot(X + 0.62, 0, 8.1, wide * 1.02, 59, -1, 0.5, 0.35) },
        { s: 4.9, shot: shot(X, 0, 6.2, wide, 57, 7, 0.5, 0.35) },
        { s: T.second[1], shot: shot(X, 0, 7.6, wide, 56, 3, 0.5, 0.35) },
        { s: 6.66, shot: shot(X + 0.62, 0, 8.0, wide * 1.04, 60, -2, 0.5, 0.35) },
        { s: T.portrait[0], shot: shot(X + 0.62, 0, 8.1, wide * 1.02, 58, 0, 0.5, 0.35) },
        { s: T.portrait[1], shot: portrait },
        { s: FILM_LEN, shot: { ...portrait, d: portrait.d * 0.96 } },
      ],
      after: [
        portrait,
        shot(REST_X, MID, REST_Z, dH(TALL, 0.21), 4, 0, 0.5, 0.5),
        shot(REST_X, MID, REST_Z, dH(TALL, 0.12), 8, 8, 0.86, 0.91),
        shot(REST_X, MID, REST_Z, dH(TALL, 0.12), 8, 8, 0.86, 1.25),
        shot(REST_X, 0, REST_Z, dH(TALL, 0.15), 4, 0, 0.7, 0.44),
        shot(REST_X, 0, REST_Z, dH(TALL, 0.2), 5, 0, 0.5, end.feet),
      ],
    };
  }
  cache = { layout, aspect, keys };
  return keys;
}

// ------------------------------------------------------------------ the frame

export interface Frame {
  shot: Shot;
  /** Mochi on the page (x, z), and whether a change of place is a hop or a shuffle */
  mx: number;
  mz: number;
  shuffle: boolean;
  mood: TeacherMood;
  /** which way it faces, in radians: positive is toward the text on its right */
  turn: number;
  /** how much of the page can be read away from the sprout's light */
  amb: number;
  /** a point on the page Mochi watches, when the visitor's pointer is still */
  gaze: boolean;
  gx: number;
  gz: number;
  /** how much of the page is there at all, and of the problem */
  sheet: number;
  problem: number;
  marks: [number, number, number];
  /** per plane: characters shown, opacity, and how far it is selected */
  reveal: number[];
  alpha: number[];
  select: number[];
  caret: Caret;
  /** per test: 0 waiting, 1 running, 2 passed, 3 failed */
  dots: number[];
  tests: number;
  /** 0 none, 1 the first verdict, 2 the second */
  verdict: number;
  /** the title behind Mochi, 1 on the cover */
  cover: number;
  level: number;
}

export function makeFrame(): Frame {
  return {
    shot: shot(0, 0, 0, 8, 5, 0, 0.5, 0.5),
    mx: 0,
    mz: 0,
    shuffle: false,
    mood: 'idle',
    turn: 0,
    amb: 0.3,
    gaze: false,
    gx: 0,
    gz: 0,
    sheet: 0,
    problem: 0,
    marks: [0, 0, 0],
    reveal: PLANES.map(() => 0),
    alpha: PLANES.map(() => 1),
    select: PLANES.map(() => 0),
    caret: { on: false, row: 0, col: 0, who: 'you' },
    dots: Array.from({ length: DOTS }, () => 0),
    tests: 0,
    verdict: 0,
    cover: 1,
    level: 3,
  };
}

/** Mochi keeps to the left margin, level with the line being read or written, so it never covers a word. */
export const MARGIN = X0 - 0.74;
const caretX = (c: Caret) => X0 + (GUT + c.col) * CW;

function run(s: number, from: number, to: number, slow: boolean, dots: number[]): void {
  const u = span(s, from, to);
  for (let i = 0; i < DOTS - 1; i++) dots[i] = u > 0.06 + 0.5 * (i / (DOTS - 2)) ? 2 : u > 0.02 + 0.5 * (i / (DOTS - 2)) ? 1 : 0;
  dots[DOTS - 1] = u >= 1 ? (slow ? 3 : 2) : u > 0.6 ? 1 : 0;
}

/**
 * The film at `s` screens of scroll. `after` is how far past the film the page is, counted in
 * sections (0 = still in the film, 1 = the rail, 2 = the lessons...).
 */
export function film(s: number, after: number, layout: Layout, aspect: number, f: Frame): Frame {
  const keys = keysFor(layout, aspect);

  // ---- camera
  // the film's own shot for this point of the scroll
  const list = keys.film;
  let n = 0;
  while (n < list.length - 2 && s >= list[n + 1].s) n++;
  mixShot(list[n].shot, list[n + 1].shot, smooth(span(s, list[n].s, list[n + 1].s)), f.shot);
  if (after > 0.0001) {
    const i = Math.min(keys.after.length - 2, Math.floor(after));
    // the first move leaves from wherever the film is, not from its last frame: scrolling back up
    // fast, `after` is still fading out while the film is already mid-way, and a fixed start would
    // hold the camera on the closing portrait over the wrong part of the story
    mixShot(i === 0 ? f.shot : keys.after[i], keys.after[i + 1], smooth(after - i), f.shot);
  }

  // ---- the page
  f.cover = 1 - smooth(span(s, 0.06, 0.5));
  f.sheet = smooth(span(s, 0.3, 0.78)) * (1 - smooth(span(s, T.portrait[0] - 0.02, T.portrait[0] + 0.3)));
  f.problem = smooth(span(s, 0.34, 0.84));
  for (let k = 0; k < 3; k++) f.marks[k] = smooth(span(s, T.marks[k][0], T.marks[k][1]));

  const caret = f.caret;
  caret.on = false;
  // the first try
  type(S1, span(s, T.first[0], T.first[1]), f.reveal, 0, caret);
  const gone = smooth(span(s, T.clear[0] + 0.16, T.clear[1]));
  for (let i = 0; i < N1; i++) {
    f.alpha[i] = i === 0 ? 1 : 1 - gone;
    // the selection sweeps down the lines that are about to go
    f.select[i] = i === 0 ? 0 : smooth(span(s, T.clear[0] + (i - 1) * 0.022, T.clear[0] + (i - 1) * 0.022 + 0.05)) * (1 - gone);
  }
  // the second pass
  for (let i = N1; i < PLANES.length; i++) {
    f.reveal[i] = 0;
    f.alpha[i] = 1;
    f.select[i] = 0;
  }
  if (s >= T.second[0]) type(S2, span(s, T.second[0], T.second[1]), f.reveal, N1, caret);
  if (s >= T.second[1]) for (let i = 0; i < SECOND.length; i++) f.reveal[N1 + i] = SECOND[i].text.length;

  // ---- tests
  f.tests = smooth(span(s, T.first[1] + 0.04, T.first[1] + 0.2));
  if (s < T.clear[0] + 0.1) {
    run(s, T.run1[0], T.run1[1], true, f.dots);
    f.verdict = s >= T.run1[1] ? 1 : 0;
  } else if (s < T.run2[0]) {
    // the old verdict clears while the code is rewritten
    for (let i = 0; i < DOTS; i++) f.dots[i] = 0;
    f.verdict = 0;
  } else {
    run(s, T.run2[0], T.run2[1], false, f.dots);
    f.verdict = s >= T.run2[1] ? 2 : 0;
  }

  // ---- Mochi: where it stands, what it watches, how it feels
  f.shuffle = false;
  f.gaze = false;
  f.turn = 0;
  f.amb = 0.34;
  let mood: TeacherMood = 'idle';
  if (s < 0.4) {
    f.mx = 0;
    f.mz = 0;
  } else if (s < T.first[0] - 0.14) {
    // reading down the problem: a hop for each line, its eyes on the phrase being marked
    let line = -1;
    for (let k = 0; k < 3; k++) if (s >= T.marks[k][0] - 0.1) line = k;
    f.mx = MARGIN;
    f.mz = line < 0 ? Z_PROB + 0.42 : PROB_LINES[line] + 0.06;
    const marking = line >= 0 && s < T.marks[line][1] + 0.03;
    mood = marking ? 'talking' : line < 0 ? 'idle' : 'thinking';
    f.turn = 0.42;
    f.gaze = line >= 0;
    f.gx = MARGIN + 1.6 + 4.5 * (line >= 0 ? f.marks[line] : 0);
    f.gz = f.mz + 0.3;
  } else if (s < T.first[1] + 0.16) {
    // the learner types: Mochi hops down a line with them and watches the caret go
    const row = caret.on ? caret.row : s < T.first[0] ? 0 : N1 - 1;
    f.mx = MARGIN;
    f.mz = rowZ(row) + 0.04;
    f.turn = 0.42;
    f.gaze = true;
    f.gx = caret.on ? caretX(caret) : MARGIN + 2;
    f.gz = f.mz + 0.25;
  } else if (s < T.clear[0]) {
    // it runs over to watch the large one
    f.mx = REST_X;
    f.mz = REST_Z;
    f.turn = -0.4;
    f.amb = 0.62;
    f.gaze = true;
    f.gx = s < T.run1[1] - 0.2 ? dotX(Math.round(span(s, T.run1[0], T.run1[1] - 0.2) * 10)) : dotX(DOTS - 1);
    f.gz = Z_TESTS + 0.3;
    mood = s < T.run1[1] ? 'thinking' : s < T.run1[1] + 0.13 ? 'nervous' : 'encourage';
    if (s >= T.run1[1] + 0.13) f.turn = 0;
  } else if (s < T.second[1] + 0.14) {
    const writing = s >= T.second[0];
    const row = caret.on ? caret.row : writing ? ROWS - 1 : 1;
    f.mx = MARGIN;
    f.mz = rowZ(row) + 0.04;
    f.turn = 0.42;
    f.gaze = true;
    f.gx = caret.on ? caretX(caret) : MARGIN + 2.4;
    f.gz = f.mz + 0.25;
    // its own lines it says aloud as it writes them
    mood = !writing ? 'thinking' : caret.on && caret.who === 'mochi' ? 'talking' : 'idle';
  } else {
    f.mx = REST_X;
    f.mz = REST_Z;
    f.amb = 0.62;
    if (s < T.run2[1]) {
      mood = 'thinking';
      f.turn = -0.4;
      f.gaze = true;
      f.gx = s < T.run2[1] - 0.16 ? dotX(Math.round(span(s, T.run2[0], T.run2[1] - 0.16) * 10)) : dotX(DOTS - 1);
      f.gz = Z_TESTS + 0.3;
    } else mood = s < T.portrait[0] + 0.2 ? 'celebrate' : 'idle';
  }
  if (after > 0.5) mood = after > 4.5 ? 'happy' : 'idle';
  f.mood = mood;
  f.level = 3;
  return f;
}

/** The lens on the sprout, for the cold open. */
export function macroShot(layout: Layout, aspect: number): Shot {
  return keysFor(layout, aspect).macro;
}
