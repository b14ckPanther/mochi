/**
 * Mochi's behaviour: moods, one-shot acts, idle quirks and the reactions to being touched.
 *
 * Every frame the brain blends one pose per mood, layers procedural motion and acts on top,
 * then eases the result through springs before writing it to the parts. Because the last step
 * is always eased, nothing can snap, whatever interrupts whatever.
 */
import * as THREE from 'three';
import { BODY_TOP, COLORS, SPEC, bodySurfaceZ, bulgeAt, type SparkParts } from './sparkParts';

export const MOODS = ['idle', 'thinking', 'talking', 'pointing', 'celebrate', 'encourage', 'happy', 'laugh', 'nervous', 'sad', 'sleep'] as const;
export type TeacherMood = (typeof MOODS)[number];

export type ParticleKind = 'heart' | 'confetti' | 'spark' | 'puff';
export type Emit = (kind: ParticleKind, origin: THREE.Vector3, count: number, dir?: number) => void;
export type Zone = 'head' | 'body' | 'sprout';

// ------------------------------------------------------------------ poses

const CH = [
  'chev', 'arc', 'round', 'swirl', 'eyeRot', 'eyeTilt', 'eyeH', 'eyeW', 'eyeY', 'gazeX', 'gazeY',
  'mouth', 'open', 'laugh', 'sweat', 'glow', 'spin', 'star', 'extL', 'extR',
  'squash', 'crouch', 'rootRoll', 'roll', 'pitch', 'yaw', 'armL', 'armR',
  'bend', 'lean', 'breath', 'breathAmp',
] as const;
type Ch = (typeof CH)[number];
type Pose = Record<Ch, number>;

/** Channels that ride an underdamped spring (a little overshoot); the rest ease without one. */
const SPRUNG = new Set<Ch>(['squash', 'crouch', 'rootRoll', 'roll', 'pitch', 'yaw', 'armL', 'armR']);
const PASS = new Set<Ch>(['bend', 'lean', 'breath', 'breathAmp', 'open']);

const BASE: Pose = {
  chev: 0, arc: 0, round: 0, swirl: 0, eyeRot: 0, eyeTilt: 0, eyeH: 1, eyeW: 1, eyeY: 0, gazeX: 0, gazeY: 0,
  mouth: 0, open: 1, laugh: 0, sweat: 0, glow: 1, spin: 0.45, star: 1, extL: 0, extR: 0,
  squash: 0, crouch: 0, rootRoll: 0, roll: 0, pitch: 0, yaw: -0.05, armL: -0.42, armR: -0.42,
  bend: 0.1, lean: 0, breath: 0.27, breathAmp: 1,
};

const POSES: Record<TeacherMood, Pose> = {
  idle: BASE,
  thinking: { ...BASE, gazeX: 0.72, gazeY: 0.85, eyeH: 0.94, roll: -0.11, yaw: 0.1, armR: 0.62, armL: -0.5, bend: 0.42, lean: -0.1, glow: 0.85, spin: 0.22, breath: 0.22 },
  talking: { ...BASE, mouth: 1, armL: -0.3, armR: -0.25, glow: 1.1, spin: 0.7, yaw: -0.02 },
  pointing: { ...BASE, yaw: -0.52, gazeX: -0.85, gazeY: 0.05, armL: 0.32, extL: 0.5, armR: -0.5, roll: 0.07, bend: 0.36, glow: 1.15, spin: 0.8 },
  celebrate: { ...BASE, glow: 1.3, spin: 1.2 },
  encourage: { ...BASE, eyeH: 0.8, eyeTilt: 0.05, gazeY: 0.14, pitch: 0.11, crouch: 0.25, armL: -0.22, armR: -0.22, yaw: 0, bend: 0.05, lean: 0.12, glow: 1.18, spin: 0.22, breath: 0.2 },
  happy: { ...BASE, arc: 1, eyeRot: 1, eyeY: 0.012, armL: -0.05, armR: -0.05, glow: 1.35, spin: 2.4, breath: 0.34, yaw: 0 },
  laugh: { ...BASE, chev: 1, mouth: 1, laugh: 1, eyeY: 0.02, pitch: -0.06, armL: 0.15, armR: 0.15, glow: 1.45, spin: 3.2, yaw: 0 },
  nervous: { ...BASE, eyeH: 0.6, eyeW: 0.92, crouch: 0.3, armL: -0.62, armR: -0.62, sweat: 1, glow: 0.8, spin: 0.9, breath: 0.5, breathAmp: 0.6, yaw: 0, bend: -0.05 },
  sad: { ...BASE, eyeTilt: 0.27, eyeY: -0.05, eyeH: 0.86, gazeY: -0.4, crouch: 0.9, squash: 0.055, pitch: 0.07, armL: -0.82, armR: -0.82, bend: 1.2, lean: 0.3, glow: 0.16, spin: 0.04, star: 0.86, breath: 0.15, breathAmp: 1.7, yaw: 0 },
  sleep: { ...BASE, eyeH: 0.09, eyeW: 1.18, eyeY: -0.035, gazeY: -0.5, crouch: 0.75, squash: 0.07, pitch: 0.16, roll: 0.09, armL: -0.9, armR: -0.9, bend: 1.35, lean: 0.35, glow: 0.22, spin: 0.03, star: 0.8, breath: 0.16, breathAmp: 2.6, yaw: 0 },
};

type ActId = 'celebrate' | 'nod' | 'startle' | 'sheepish' | 'dizzy' | 'annoyed' | 'giggle' | 'whoa' | 'look' | 'yawn' | 'tap' | 'sneeze';
const ACT_LEN: Record<ActId, number> = {
  celebrate: 1.5, nod: 1.7, startle: 0.5, sheepish: 1.3, dizzy: 1.8, annoyed: 1.4, giggle: 1.0, whoa: 0.6, look: 2.7, yawn: 2.9, tap: 2.3, sneeze: 1.9,
};
const QUIRKS: ActId[] = ['look', 'yawn', 'tap', 'sneeze'];
const BARS: Partial<Pose> = { chev: 0, arc: 0, round: 0, swirl: 0, eyeRot: 0, eyeTilt: 0, eyeH: 1, eyeW: 1 };

// ------------------------------------------------------------------ maths

const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const TAU = Math.PI * 2;
const sat = (x: number) => clamp(x, 0, 1);
const smooth = (x: number) => {
  const c = sat(x);
  return c * c * (3 - 2 * c);
};
/** 0 before a, 1 between, 0 after b, with soft edges of width e. */
const win = (t: number, a: number, b: number, e = 0.1) => smooth((t - a) / e) * (1 - smooth((t - (b - e)) / e));
const bell = (t: number, c: number, w: number) => Math.exp(-(((t - c) / w) ** 2));
const hop = (t: number, a: number, d: number) => {
  const u = (t - a) / d;
  return u > 0 && u < 1 ? 4 * u * (1 - u) : 0;
};
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const hash1 = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const noise1 = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  return mix(hash1(i), hash1(i + 1), f * f * (3 - 2 * f));
};

function smoothDamp(cur: number, target: number, vel: { v: number }, time: number, dt: number): number {
  const omega = 2 / Math.max(1e-4, time);
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (vel.v + omega * change) * dt;
  vel.v = (vel.v - omega * temp) * exp;
  return target + (change + temp) * exp;
}

class Spring {
  x = 0;
  v = 0;
  constructor(private k: number, private zeta: number, x = 0) {
    this.x = x;
  }
  step(target: number, dt: number): number {
    const c = 2 * this.zeta * Math.sqrt(this.k);
    const h = dt / 2;
    for (let i = 0; i < 2; i++) {
      this.v += (-this.k * (this.x - target) - c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

function mixTo(p: Pose, to: Partial<Pose>, w: number): void {
  if (w <= 0) return;
  for (const k in to) {
    const key = k as Ch;
    p[key] = mix(p[key], to[key] as number, w);
  }
}

// ------------------------------------------------------------------ brain

export class SparkBrain {
  onPet: (() => void) | undefined;
  emit: Emit = () => {};
  /** 'grab', 'grabbing', 'pointer' or '' — what the cursor should be right now. */
  cursor = '';
  /** Light given off by the sprout, for the scene's point light. */
  glowOut = 1;

  private mood: TeacherMood = 'idle';
  private moodT = 0;
  private level = 1;
  private motion = 1;
  private now = 0;

  private w = Object.fromEntries(MOODS.map((m) => [m, m === 'idle' ? 1 : 0])) as Record<TeacherMood, number>;
  private wv = Object.fromEntries(MOODS.map((m) => [m, { v: 0 }])) as Record<TeacherMood, { v: number }>;
  private p: Pose = { ...BASE };
  private out: Pose = { ...BASE };
  private vel = Object.fromEntries(CH.map((c) => [c, { v: 0 }])) as Record<Ch, { v: number }>;
  private springs = Object.fromEntries(CH.map((c) => [c, new Spring(230, 0.5, BASE[c])])) as Record<Ch, Spring>;

  private act: { id: ActId; t: number; dir: number; fired: boolean } | null = null;
  private lastQuirk: ActId | null = null;
  private quirkAt = rand(7, 12);
  private lastTouch = -10;

  private breathPhase = 0;
  private blinkAt = rand(1.5, 3.5);
  private blinkT = -1;
  private shiftAt = rand(4, 7);
  private shiftT = -1;
  private shiftDir = 1;
  private dartAt = 0;
  private dartX = 0;
  private dartY = 0;
  private spinAngle = 0;
  private eyeSpin = 0;

  private pointer = { inside: false, x: 0, y: 0.6, lastMove: -10 };
  private hoverW = { x: 0, v: { v: 0 } };
  private over: Zone | null = null;
  private pet = { energy: 0, dirAcc: 0, lastSign: 0, lastReversal: -10, time: 0, idle: 10, fired: false, laughed: false, x: 0, heartAt: 0 };
  private petW = { x: 0, v: { v: 0 } };
  private drag = { active: false, zone: null as Zone | null, dx: 0, dy: 0, moved: 0, downAt: 0, x: 0 };
  private pokes: number[] = [];
  private jRoll = new Spring(120, 0.16);
  private jPitch = new Spring(120, 0.18);
  private jStretch = new Spring(150, 0.2);
  private jTarget = { roll: 0, pitch: 0, stretch: 0 };

  // the sprout is two loose joints
  private sAz = new Spring(95, 0.2);
  private sAx = new Spring(95, 0.22);
  private sBz = new Spring(60, 0.18);
  private sBx = new Spring(60, 0.2);
  private headX = 0;
  private headY = 0;
  private headLift = 0;
  private headVx = 0;
  private headVy = 0;

  private readonly light: THREE.PointLight;
  private readonly cHot = new THREE.Color(COLORS.hot);
  private readonly cEmber = new THREE.Color(COLORS.ember);
  private readonly cTmp = new THREE.Color();
  private readonly v1 = new THREE.Vector3();
  private readonly v2 = new THREE.Vector3();
  private readonly n1 = new THREE.Vector3();
  private readonly q1 = new THREE.Quaternion();
  private readonly q2 = new THREE.Quaternion();
  private readonly Z = new THREE.Vector3(0, 0, 1);

  constructor(private parts: SparkParts) {
    this.light = new THREE.PointLight('#FFA774', 0.3, 2.4, 2);
    this.light.position.set(0, 0.05, 0.16);
    parts.flair.add(this.light);
  }

  setMood(mood: TeacherMood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    this.moodT = 0;
    this.jStretch.v += 0.9 * this.motion; // a small pop on every change of heart
    if (mood === 'celebrate') this.start('celebrate');
    else if (mood === 'encourage') this.start('nod');
    else if (this.act && (this.act.id === 'celebrate' || this.act.id === 'nod' || QUIRKS.includes(this.act.id))) this.act = null;
    if (mood === 'idle') this.quirkAt = this.now + rand(9, 15);
  }

  /** Call once after construction if the first mood is not idle. */
  prime(mood: TeacherMood): void {
    for (const m of MOODS) this.w[m] = m === mood ? 1 : 0;
    this.mood = mood;
    if (mood === 'celebrate') this.start('celebrate');
    if (mood === 'encourage') this.start('nod');
  }

  setLevel(level: number): void {
    this.level = clamp(Math.round(level), 1, 10);
  }

  setReducedMotion(reduced: boolean): void {
    this.motion = reduced ? 0.22 : 1;
  }

  // ---- touch

  /** Pointer position on the plane of the face, in world units. */
  pointerAt(x: number, y: number, inside: boolean): void {
    if (inside && (Math.abs(x - this.pointer.x) > 0.004 || Math.abs(y - this.pointer.y) > 0.004)) this.pointer.lastMove = this.now;
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.inside = inside;
  }

  hover(zone: Zone | null): void {
    this.over = zone;
  }

  /** A pointer movement of (dx, dy) world units and `px` pixels, over the hovered zone or wherever a drag started. */
  stroke(dx: number, dy: number, px: number): void {
    const handX = this.pointer.x;
    const zone = this.drag.active ? this.drag.zone : this.over;
    if (this.drag.active) {
      this.drag.dx += dx;
      this.drag.dy += dy;
      this.drag.moved += px;
    }
    if (zone === 'head') {
      const pet = this.pet;
      pet.energy = Math.min(1.6, pet.energy + Math.abs(dx) * 2.3 + Math.abs(dy) * 0.9);
      pet.x = handX;
      const s = Math.sign(dx);
      if (s !== 0) {
        if (s !== pet.lastSign) {
          if (Math.abs(pet.dirAcc) > 0.035) pet.lastReversal = this.now;
          pet.dirAcc = 0;
          pet.lastSign = s;
        }
        pet.dirAcc += dx;
      }
      this.lastTouch = this.now;
    }
  }

  press(zone: Zone): void {
    const handX = this.pointer.x;
    this.drag = { active: true, zone, dx: 0, dy: 0, moved: 0, downAt: this.now, x: handX };
    this.lastTouch = this.now;
    if (zone === 'sprout') this.flick(handX);
  }

  release(): void {
    const d = this.drag;
    if (!d.active) return;
    d.active = false;
    this.lastTouch = this.now;
    if (d.zone === 'body') {
      if (d.moved < 7 && this.now - d.downAt < 0.35) this.poke(d.x);
      else if (Math.abs(this.jRoll.x) > 0.3 && !this.busyWithMood()) this.start('whoa');
    }
    this.jTarget.roll = 0;
    this.jTarget.pitch = 0;
    this.jTarget.stretch = 0;
  }

  private flick(handX: number): void {
    const dir = handX >= this.headX ? 1 : -1;
    this.sAz.v += 9 * dir;
    this.sBz.v += 14 * dir;
    this.emit('spark', this.parts.star.getWorldPosition(this.v1), 2, -dir);
  }

  private busyWithMood(): boolean {
    return !!this.act && (this.act.id === 'celebrate' || this.act.id === 'nod');
  }

  private poke(handX: number): void {
    const dir = handX >= this.headX ? 1 : -1;
    this.pokes = this.pokes.filter((t) => this.now - t < 2.6);
    this.pokes.push(this.now);
    this.jStretch.v += 2.2;
    this.jRoll.v += 1.6 * dir;
    if (this.busyWithMood() || this.act?.id === 'dizzy' || this.act?.id === 'annoyed') return;
    if (this.pokes.length >= 3) {
      this.pokes = [];
      this.start('dizzy', dir);
    } else {
      this.start('startle', dir);
      this.emit('spark', this.parts.star.getWorldPosition(this.v1), 3);
    }
  }

  private start(id: ActId, dir = 1): void {
    this.act = { id, t: 0, dir, fired: false };
  }

  // ---- the frame

  update(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    if (dt <= 0) return;
    this.now += dt;
    this.moodT += dt;
    const t = this.now;
    const m = this.motion;
    const p = this.p;

    // mood weights. Celebrate hands back to the resting pose once the jump has landed.
    const target: TeacherMood = this.mood === 'celebrate' && this.moodT > 1.5 ? 'idle' : this.mood;
    for (const mood of MOODS) this.w[mood] = smoothDamp(this.w[mood], mood === target ? 1 : 0, this.wv[mood], 0.16, dt);
    const w = this.w;
    for (const c of CH) {
      let s = 0;
      for (const mood of MOODS) s += w[mood] * POSES[mood][c];
      p[c] = s;
    }

    const fx = { x: 0, y: 0, squash: 0, roll: 0, rootRoll: 0, pitch: 0, yaw: 0, armL: 0, armR: 0, footL: 0, footR: 0, air: 0, glow: 1, lid: 1, mouthW: 0, kick: 0 };

    // breathing
    this.breathPhase += dt * TAU * p.breath;
    const br = Math.sin(this.breathPhase);
    fx.squash += 0.017 * p.breathAmp * br * mix(0.5, 1, m);
    fx.armL += 0.035 * br;
    fx.armR += 0.035 * br;

    // idle: weight shifts and a wandering eye
    if (t > this.shiftAt) {
      this.shiftT = 0;
      this.shiftDir = -this.shiftDir;
      this.shiftAt = t + rand(5, 9);
    }
    if (this.shiftT >= 0) {
      this.shiftT += dt;
      const e = win(this.shiftT, 0, 2.6, 0.7) * w.idle * m;
      p.rootRoll += this.shiftDir * 0.04 * e;
      fx.x -= this.shiftDir * 0.018 * e;
      if (this.shiftDir > 0) fx.footR += 0.012 * e;
      else fx.footL += 0.012 * e;
      if (this.shiftT > 2.6) this.shiftT = -1;
    }
    p.gazeX += 0.17 * Math.sin(t * 0.41 + 0.7) * w.idle;
    p.gazeY += 0.07 * Math.sin(t * 0.29) * w.idle;

    // happy: sway with a little hop at each end
    {
      const ph = t * TAU * 0.85;
      const k = w.happy * m;
      p.rootRoll += 0.075 * Math.sin(ph) * k;
      fx.y += 0.05 * Math.sin(ph) ** 2 * k;
      fx.squash += 0.035 * Math.cos(2 * ph) * k;
      fx.armL += 0.24 * Math.sin(ph + 0.5) * k;
      fx.armR -= 0.24 * Math.sin(ph + 0.5) * k;
      p.bend += 0.22 * Math.sin(ph - 0.7) * k;
    }

    // laugh: fast shoulder bounce, wiggling arms, flickering sprout
    const laughBeat = Math.sin(t * TAU * 5.6);
    {
      const k = w.laugh * m;
      const env = 0.65 + 0.35 * Math.sin(t * TAU * 0.7);
      fx.squash += 0.05 * laughBeat * env * k;
      fx.y += 0.024 * Math.max(0, -laughBeat) * env * k;
      fx.armL += 0.3 * Math.sin(t * TAU * 5.6 + 0.8) * k;
      fx.armR += 0.3 * Math.sin(t * TAU * 5.6 + 2.2) * k;
      fx.glow *= 1 + 0.3 * w.laugh * Math.sin(t * TAU * 9.1) * Math.sin(t * TAU * 1.3);
      fx.mouthW += 0.1 * laughBeat * w.laugh;
      p.open -= w.laugh * 0.18 * (0.5 - 0.5 * laughBeat);
    }

    // talking: syllables with short pauses
    {
      const k = w.talking;
      const gate = smooth((Math.sin(t * 1.45) + 0.78) / 0.5);
      const syl = Math.abs(Math.sin(t * TAU * 2.7 + 0.8 * Math.sin(t * 1.9)));
      const open = gate * (0.16 + 0.84 * syl * (0.6 + 0.4 * Math.sin(t * TAU * 0.63 + 1)));
      p.open -= k * (1 - open);
      fx.squash += 0.014 * (syl - 0.5) * gate * k * m;
      fx.y += 0.008 * syl * gate * k * m;
      p.armR += 0.4 * smooth(Math.sin(t * 0.9) * 1.5) * gate * k;
      p.armL += 0.3 * smooth(Math.sin(t * 0.9 + 2.4) * 1.5) * gate * k;
      fx.armR += 0.07 * Math.sin(t * 5.1) * gate * k * m;
      p.yaw += 0.07 * Math.sin(t * 0.8) * k;
      p.roll += 0.03 * Math.sin(t * 1.1) * k;
      fx.glow *= 1 + 0.25 * open * k;
    }

    // thinking: slow sway, a tapping nub, a dim pulsing sprout
    {
      const k = w.thinking;
      p.roll += 0.02 * Math.sin(t * 0.7) * k;
      p.gazeX += 0.12 * Math.sin(t * 0.53) * k;
      p.gazeY += 0.06 * Math.sin(t * 0.37 + 1) * k;
      fx.armR += 0.08 * Math.max(0, Math.sin(t * TAU * 1.1)) ** 2 * k * m;
      fx.glow *= 1 - k * (0.16 + 0.2 * Math.sin(t * TAU * 0.33));
      p.bend += 0.12 * Math.sin(t * 0.9) * k;
    }

    // pointing: small jabs toward the editor, and a glance back at the learner now and then
    {
      const k = w.pointing;
      const jab = Math.max(0, Math.sin(t * TAU * 0.7)) ** 3;
      p.extL += 0.22 * jab * k * m;
      fx.x -= 0.015 * jab * k * m;
      const peek = win((t * 0.3) % 1, 0.72, 0.95, 0.07);
      p.gazeX += 0.8 * peek * k;
    }

    // nervous: darting eyes, shivers, tapping feet, an unsteady sprout
    {
      const k = w.nervous;
      if (t > this.dartAt) {
        this.dartX = rand(-1, 1);
        this.dartY = rand(-0.5, 0.45);
        this.dartAt = t + rand(0.22, 0.7);
      }
      p.gazeX += this.dartX * 0.85 * k;
      p.gazeY += this.dartY * 0.6 * k;
      fx.x += 0.006 * Math.sin(t * TAU * 16) * (0.5 + 0.5 * Math.sin(t * 2.3)) * k * m;
      fx.roll += 0.012 * Math.sin(t * TAU * 12.3) * k * m;
      const burst = smooth((Math.sin(t * 1.7) + 0.3) / 0.4);
      fx.footL += 0.04 * Math.max(0, Math.sin(t * TAU * 4.6)) * burst * k * m;
      fx.footR += 0.04 * Math.max(0, Math.sin(t * TAU * 4.6 + Math.PI)) * burst * k * m;
      fx.armL += 0.05 * Math.sin(t * TAU * 9) * k * m;
      fx.armR += 0.05 * Math.sin(t * TAU * 9 + 1) * k * m;
      fx.glow *= 1 + k * (-0.3 + 0.6 * noise1(t * 9));
      p.spin += k * 2 * (noise1(t * 3 + 5) - 0.5);
      fx.kick += k * 0.6 * (noise1(t * 14) - 0.5) * m;
    }

    // sad: the sprout sways as it hangs
    p.bend += 0.08 * Math.sin(t * 0.6) * w.sad;

    // after the celebration jump: a moment of pleased eyes, and a warmer sprout while the mood lasts
    if (this.mood === 'celebrate') {
      mixTo(p, { ...BARS, arc: 1, eyeRot: 1 }, win(this.moodT, 1.3, 2.6, 0.25));
      p.glow += 0.3 * smooth((this.moodT - 1.4) / 0.4);
      p.spin += 0.8 * smooth((this.moodT - 1.4) / 0.4);
    }

    // ---- being petted
    const pet = this.pet;
    pet.energy *= Math.exp(-2.4 * dt);
    const petting = pet.energy > 0.3 && (t - pet.lastReversal < 1.1 || (this.drag.active && this.drag.zone === 'head'));
    if (petting) {
      pet.time += dt;
      pet.idle = 0;
      this.lastTouch = t;
      if (pet.time >= 1 && !pet.fired) {
        pet.fired = true;
        this.onPet?.();
      }
      if (pet.time >= 2 && !pet.laughed && !this.busyWithMood()) {
        pet.laughed = true;
        this.start('giggle');
        this.emit('heart', this.headTop(), 3);
      }
      if (t > pet.heartAt && pet.time > 0.35) {
        pet.heartAt = t + rand(0.32, 0.5);
        this.emit('heart', this.headTop().setX(this.v1.x + clamp(pet.x - this.headX, -0.4, 0.4)), 1);
      }
    } else {
      pet.idle += dt;
      if (pet.idle > 0.9) {
        pet.time = 0;
        pet.fired = false;
        pet.laughed = false;
      }
    }
    const pw = (this.petW.x = smoothDamp(this.petW.x, petting || pet.idle < 0.35 ? 1 : 0, this.petW.v, 0.12, dt));
    if (pw > 0.001) {
      mixTo(p, { ...BARS, arc: 1, eyeRot: 1, eyeY: 0.01, mouth: 0, sweat: 0 }, pw);
      p.squash += (0.08 + 0.05 * Math.min(1, pet.energy)) * pw;
      p.crouch += 0.6 * pw;
      p.roll += clamp(-(pet.x - this.headX) * 0.24, -0.15, 0.15) * pw;
      p.pitch += 0.04 * pw;
      p.armL += 0.32 * pw;
      p.armR += 0.32 * pw;
      p.glow += 0.55 * pw;
      p.spin += 2.2 * pw;
      p.bend = mix(p.bend, clamp(-(pet.x - this.headX) * 0.9, -0.5, 0.5), pw);
      p.lean = mix(p.lean, 0, pw);
    }

    // ---- eyes follow the cursor while it is only hovering
    const hovering = this.pointer.inside && t - this.pointer.lastMove < 4.5;
    const hw = (this.hoverW.x = smoothDamp(this.hoverW.x, hovering ? 1 : 0, this.hoverW.v, 0.2, dt));
    if (hw > 0.001) {
      const gx = clamp((this.pointer.x - this.headX) / 0.85, -1, 1);
      const gy = clamp((this.pointer.y - (SPEC.eyeY + this.headY)) / 0.75, -1, 1);
      const wg = hw * 0.92 * (1 - pw) * (1 - 0.45 * (w.pointing + w.thinking + w.nervous));
      p.gazeX = mix(p.gazeX, gx, wg);
      p.gazeY = mix(p.gazeY, gy, wg);
      p.yaw += 0.09 * gx * wg;
      p.pitch -= 0.03 * gy * wg;
    }

    // ---- dragged like a jelly toy
    if (this.drag.active && this.drag.zone === 'body' && this.drag.moved > 7) {
      this.jTarget.roll = clamp(-this.drag.dx * 0.85, -0.55, 0.55);
      this.jTarget.stretch = clamp(this.drag.dy * 0.45, -0.22, 0.26);
      this.jTarget.pitch = clamp(-this.drag.dy * 0.12, -0.1, 0.1);
      p.eyeW += 0.12;
      p.eyeH += 0.06;
      this.lastTouch = t;
    }
    fx.roll += this.jRoll.step(this.jTarget.roll, dt);
    fx.pitch += this.jPitch.step(this.jTarget.pitch, dt);
    fx.squash -= this.jStretch.step(this.jTarget.stretch, dt);
    fx.x += -this.jRoll.x * 0.12;

    // ---- idle quirks
    if (this.mood !== 'idle' || this.act || pw > 0.05 || this.drag.active || t - this.lastTouch < 4) {
      if (this.quirkAt - t < 3) this.quirkAt = t + rand(4, 8);
    } else if (t > this.quirkAt) {
      const pool = QUIRKS.filter((q) => q !== this.lastQuirk);
      const id = pool[Math.floor(Math.random() * pool.length)];
      this.lastQuirk = id;
      this.quirkAt = t + rand(10, 20);
      this.start(id, Math.random() < 0.5 ? -1 : 1);
    }

    // ---- acts
    if (this.act) this.runAct(this.act, dt, p, fx);

    // ---- blinking (only bar-like eyes blink)
    if (t > this.blinkAt) {
      this.blinkT = 0;
      this.blinkAt = t + (Math.random() < 0.18 ? 0.3 : rand(2.2, 5.5) * (1 + w.sad - 0.5 * w.nervous));
    }
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      const b = this.blinkT < 0.055 ? this.blinkT / 0.055 : 1 - (this.blinkT - 0.055) / 0.11;
      if (this.blinkT > 0.165) this.blinkT = -1;
      fx.lid *= 1 - 0.9 * smooth(b) * (1 - sat(p.arc + p.chev + p.swirl));
    }

    // ---- ease everything
    const o = this.out;
    for (const c of CH) {
      if (PASS.has(c)) o[c] = p[c];
      else if (SPRUNG.has(c)) o[c] = this.springs[c].step(p[c], dt);
      else o[c] = smoothDamp(o[c], p[c], this.vel[c], c === 'gazeX' || c === 'gazeY' ? 0.085 : 0.065, dt);
    }

    this.write(o, fx, dt);
  }

  private headTop(): THREE.Vector3 {
    return this.parts.root.localToWorld(this.v1.set(0, BODY_TOP, 0.1));
  }

  private runAct(act: NonNullable<SparkBrain['act']>, dt: number, p: Pose, fx: { [k: string]: number }): void {
    act.t += dt;
    const u = act.t;
    const m = this.motion;
    const t = this.now;
    const once = (at: number, fn: () => void) => {
      if (!act.fired && u >= at) {
        act.fired = true;
        fn();
      }
    };

    switch (act.id) {
      case 'celebrate': {
        const a = hop(u, 0.17, 0.56);
        const b = hop(u, 0.86, 0.3);
        fx.y += (0.36 * m + 0.03) * a + 0.08 * m * b;
        fx.air = Math.max(a, b * 0.5);
        p.squash += 0.2 * win(u, 0, 0.19, 0.09) - 0.15 * win(u, 0.17, 0.52, 0.1) + 0.26 * win(u, 0.71, 0.86, 0.05) + 0.1 * win(u, 1.14, 1.25, 0.05);
        p.crouch += 0.9 * win(u, 0, 0.19, 0.09) + 0.8 * win(u, 0.71, 0.88, 0.06);
        mixTo(p, { ...BARS, chev: 1, eyeY: 0.02 }, win(u, 0.03, 1.35, 0.1));
        const up = win(u, 0.1, 1.25, 0.14);
        p.armL = mix(p.armL, 1.05, up);
        p.armR = mix(p.armR, 1.05, up);
        fx.armL += 0.22 * Math.sin(u * 34) * a * m;
        fx.armR += 0.22 * Math.sin(u * 34 + 1.5) * a * m;
        if (u > 0.17) {
          p.glow += 1.7 * Math.exp(-(u - 0.17) * 2.2);
          p.spin += 10 * Math.exp(-(u - 0.17) * 1.8);
          p.star += 0.45 * Math.exp(-(u - 0.17) * 3);
        }
        once(0.22, () => this.emit('confetti', this.headTop(), m < 1 ? 6 : 16));
        break;
      }
      case 'nod': {
        const n = Math.sin(Math.PI * sat((u - 0.25) / 1.3)) ** 2;
        p.pitch += 0.17 * n;
        p.crouch += 0.3 * n;
        fx.lid *= 1 - 0.9 * bell(u, 0.9, 0.11);
        break;
      }
      case 'startle': {
        fx.y += 0.11 * hop(u, 0, 0.3) * mix(0.3, 1, m);
        fx.air = hop(u, 0, 0.3) * 0.6;
        mixTo(p, { ...BARS, round: 1, mouth: 0 }, win(u, 0, 0.7, 0.05));
        p.armL = mix(p.armL, 0.55, win(u, 0, 0.45, 0.06));
        p.armR = mix(p.armR, 0.55, win(u, 0, 0.45, 0.06));
        p.star += 0.5 * Math.exp(-u * 6);
        p.glow += 1.3 * Math.exp(-u * 5);
        p.spin += 8 * Math.exp(-u * 4);
        break;
      }
      case 'sheepish': {
        const e = win(u, 0, 1.3, 0.22);
        mixTo(p, { ...BARS, eyeH: 0.7, gazeX: -act.dir * 0.75, gazeY: -0.32, mouth: 0 }, e);
        p.roll += act.dir * 0.05 * e;
        p.armL = mix(p.armL, -0.62, e);
        p.armR = mix(p.armR, -0.62, e);
        p.crouch += 0.3 * e;
        fx.lid *= 1 - 0.9 * Math.min(1, bell(u, 0.38, 0.05) + bell(u, 0.62, 0.05));
        break;
      }
      case 'dizzy': {
        const e = win(u, 0, 1.8, 0.22);
        mixTo(p, { ...BARS, swirl: 1, mouth: 0 }, e);
        this.eyeSpin += dt * 8;
        const ph = u * TAU * 1.15;
        fx.roll += 0.13 * Math.sin(ph) * e * mix(0.4, 1, m);
        fx.pitch += 0.07 * Math.cos(ph) * e * mix(0.4, 1, m);
        fx.x += 0.03 * Math.sin(ph + 1) * e * m;
        p.armL = mix(p.armL, -0.75, e);
        p.armR = mix(p.armR, -0.75, e);
        p.bend += 0.7 * Math.sin(ph - 0.8) * e;
        fx.glow *= 1 - 0.35 * e * noise1(t * 11);
        break;
      }
      case 'annoyed': {
        const e = win(u, 0, 1.4, 0.16);
        mixTo(p, { ...BARS, chev: 1, eyeH: 0.78, eyeY: -0.015, mouth: 0 }, e);
        p.squash += -0.085 * win(u, 0.08, 0.58, 0.14) + 0.13 * win(u, 0.56, 0.72, 0.05);
        p.yaw += 0.2 * act.dir * win(u, 0.2, 1.25, 0.2);
        p.armL = mix(p.armL, 0.02, e);
        p.armR = mix(p.armR, 0.02, e);
        p.extL -= 0.14 * e;
        p.extR -= 0.14 * e;
        p.glow += 0.9 * bell(u, 0.62, 0.1);
        once(0.58, () => {
          this.sAz.v += 7 * act.dir;
          this.emit('puff', this.parts.root.localToWorld(this.v1.set(0, SPEC.armY + 0.1, 0.2)), 2);
        });
        break;
      }
      case 'giggle': {
        const e = win(u, 0, 1.0, 0.13);
        mixTo(p, { ...BARS, chev: 1, eyeY: 0.02, mouth: 1, laugh: 1, open: 0.85 }, e);
        const beat = Math.sin(u * TAU * 6);
        fx.squash += 0.05 * beat * e * m;
        fx.y += 0.022 * Math.max(0, -beat) * e * m;
        fx.armL += 0.3 * Math.sin(u * TAU * 6 + 0.8) * e * m;
        fx.armR += 0.3 * Math.sin(u * TAU * 6 + 2.2) * e * m;
        fx.mouthW += 0.1 * beat * e;
        p.pitch -= 0.05 * e;
        break;
      }
      case 'whoa':
        mixTo(p, { ...BARS, round: 1, mouth: 0 }, win(u, 0, 0.6, 0.1));
        break;
      case 'look': {
        const l = win(u, 0.1, 1.15, 0.22);
        const r = win(u, 1.35, 2.4, 0.22);
        p.gazeX += act.dir * (0.95 * r - 0.95 * l);
        p.gazeY += 0.2 * (l + r);
        p.yaw += act.dir * 0.16 * (r - l);
        p.bend += act.dir * 0.25 * (l - r);
        fx.lid *= 1 - 0.9 * bell(u, 1.25, 0.06);
        break;
      }
      case 'yawn': {
        const e = win(u, 0.15, 2.3, 0.55);
        mixTo(p, { ...BARS, eyeH: 0.13, eyeY: 0.01, mouth: 1, laugh: 0, open: 0.3 + 0.9 * e }, smooth(e * 1.6));
        p.squash -= 0.09 * e;
        p.pitch -= 0.07 * e;
        p.armL += 0.75 * e;
        p.armR += 0.75 * e;
        p.bend *= 1 - e;
        fx.roll += 0.03 * Math.sin(u * 42) * win(u, 2.35, 2.8, 0.12) * m;
        break;
      }
      case 'tap': {
        const e = win(u, 0.1, 2.2, 0.2);
        const ph = (u - 0.1) * TAU * 4.5;
        fx.footL += 0.055 * Math.max(0, Math.sin(ph)) * e * mix(0.4, 1, m);
        fx.footR += 0.055 * Math.max(0, Math.sin(ph + Math.PI)) * e * mix(0.4, 1, m);
        fx.y += 0.012 * Math.abs(Math.sin(ph)) * e * m;
        fx.rootRoll += 0.035 * Math.sin(ph / 2) * e * m;
        mixTo(p, { ...BARS, arc: 1, eyeRot: 1 }, e);
        p.armL += (0.45 + 0.2 * Math.sin(ph / 2)) * e;
        p.armR += (0.45 - 0.2 * Math.sin(ph / 2)) * e;
        p.spin += 2 * e;
        break;
      }
      case 'sneeze': {
        const a = win(u, 0.1, 1.02, 0.3);
        const choo = win(u, 0.98, 1.18, 0.05);
        mixTo(p, { ...BARS, eyeH: 0.42 }, a * (1 - choo));
        mixTo(p, { ...BARS, eyeH: 0.12 }, choo);
        mixTo(p, { ...BARS, round: 1 }, win(u, 1.2, 1.6, 0.08));
        p.pitch += -0.1 * a + 0.22 * choo;
        p.squash += -0.06 * a + 0.16 * choo;
        p.lean += -0.6 * a;
        fx.y += 0.006 * Math.sin(u * 50) * win(u, 0.5, 0.95, 0.1) * m;
        if (u > 1) p.glow += 1.4 * Math.exp(-(u - 1) * 6);
        once(1.0, () => {
          this.sAx.v += 8;
          this.sBx.v += 12;
          this.emit('spark', this.parts.star.getWorldPosition(this.v1), 1, 0);
        });
        break;
      }
    }

    if (u >= ACT_LEN[act.id]) {
      if (act.id === 'startle') this.act = { id: 'sheepish', t: 0, dir: act.dir, fired: false };
      else if (act.id === 'dizzy') this.act = { id: 'annoyed', t: 0, dir: act.dir, fired: false };
      else this.act = null;
    }
  }

  private write(o: Pose, fx: { [k: string]: number }, dt: number): void {
    const P = this.parts;
    const S = SPEC;
    const t = this.now;
    const m = this.motion;

    // root: rocking and jumping carry the feet with them
    const x = fx.x;
    const y = Math.max(0, fx.y);
    P.root.position.set(x, y, 0);
    P.root.rotation.set(0, o.yaw + fx.yaw, o.rootRoll + fx.rootRoll);

    // body: squash and stretch from the base, leaning over planted feet
    const sq = clamp(o.squash + fx.squash, -0.3, 0.42);
    const wide = 1 + sq * 0.55;
    P.body.scale.set(wide, 1 - sq, wide);
    const crouch = clamp(o.crouch, -0.5, 1.4);
    P.body.position.y = S.bodyY0 - crouch * 0.04;
    const roll = o.roll + fx.roll;
    P.body.rotation.set(o.pitch + fx.pitch, 0, roll);
    const bulge = clamp(sq * 2.4, -0.5, 1);
    P.body.morphTargetInfluences![0] = bulge;

    // feet
    const air = sat(fx.air);
    const foot = (f: THREE.Mesh, sx: number, lift: number) => {
      f.position.set(sx * (S.footX + crouch * 0.012 + Math.max(0, sq) * 0.05), S.ankleY + lift - air * 0.03, 0.02);
      f.rotation.set(-lift * 5 + air * 0.4, sx * (0.08 + crouch * 0.06), -sx * air * 0.12);
    };
    foot(P.footL, -1, fx.footL);
    foot(P.footR, 1, fx.footR);

    // arms
    const armOut = bulge * bulgeAt(S.armY) * S.armX * 0.7;
    P.armL.position.x = -(S.armX + armOut);
    P.armR.position.x = S.armX + armOut;
    P.armL.rotation.z = -(o.armL + fx.armL);
    P.armR.rotation.z = o.armR + fx.armR;
    P.armL.scale.x = 1 + o.extL;
    P.armR.scale.x = 1 + o.extR;

    // face: slides over the surface with the gaze
    const ox = o.gazeX * 0.085;
    const oy = o.eyeY + o.gazeY * 0.052;
    const onSurface = (obj: THREE.Mesh, px: number, py: number, lift: number, spin: number) => {
      const swell = 1 + bulge * bulgeAt(py);
      const z = bodySurfaceZ(px, py);
      const e = 0.02;
      this.n1.set(-(bodySurfaceZ(px + e, py) - bodySurfaceZ(px - e, py)) / (2 * e), -(bodySurfaceZ(px, py + e) - bodySurfaceZ(px, py - e)) / (2 * e), 1).normalize();
      obj.position.set(px * swell, py - S.bodyY0, z * swell + lift);
      this.q1.setFromUnitVectors(this.Z, this.n1);
      obj.quaternion.copy(this.q1).multiply(this.q2.setFromAxisAngle(this.Z, spin));
    };
    const swirl = sat(o.swirl);
    const spinL = o.eyeRot * (Math.PI / 2) - o.eyeTilt + (this.eyeSpin % TAU) * swirl;
    const lid = clamp(o.eyeH * fx.lid, 0.06, 1.4);
    onSurface(P.eyeL, -S.eyeX + ox, S.eyeY + oy, 0.004, spinL);
    onSurface(P.eyeR, S.eyeX + ox, S.eyeY + oy, 0.004, -spinL);
    const morphs = [sat(o.chev), sat(o.arc), sat(o.round), swirl];
    const total = morphs[0] + morphs[1] + morphs[2] + morphs[3];
    const norm = total > 1 ? 1 / total : 1;
    for (const eye of [P.eyeL, P.eyeR]) {
      eye.scale.set(o.eyeW, lid, 1);
      for (let i = 0; i < 4; i++) eye.morphTargetInfluences![i] = morphs[i] * norm;
    }

    const mouth = smooth(o.mouth);
    P.mouth.visible = mouth > 0.02;
    if (P.mouth.visible) {
      const open = sat(o.open);
      const lg = sat(o.laugh);
      onSurface(P.mouth, ox * 0.7, S.mouthY + oy * 0.6 - lg * 0.012, -0.004, 0);
      const size = mouth * (1.25 - 0.25 * lg);
      P.mouth.scale.set(size * (0.85 + 0.15 * open + fx.mouthW), size * (0.2 + 0.8 * open), 1);
      P.mouth.morphTargetInfluences![0] = lg;
    }

    // sweat drop: forms on the brow, slides, lets go
    const sweat = sat(o.sweat);
    P.sweat.visible = sweat > 0.02;
    if (P.sweat.visible) {
      const ph = (t * 0.5) % 1;
      const sx = 0.36;
      const sy = 0.93 - 0.2 * ph * ph;
      const size = sweat * smooth(ph / 0.15) * (1 - smooth((ph - 0.82) / 0.18));
      P.sweat.position.set(sx, sy - S.bodyY0, bodySurfaceZ(sx, sy) + 0.03);
      P.sweat.scale.setScalar(Math.max(0.001, size));
    }

    // sprout: two loose joints that lag behind the head and settle with a wobble
    const hx = x - (o.rootRoll + roll) * 0.95;
    const hy = y - sq * 0.9;
    const vx = (hx - this.headX) / dt;
    const vy = (hy - this.headLift) / dt;
    this.headVx = mix(this.headVx, vx, 0.35);
    this.headVy = mix(this.headVy, vy, 0.35);
    this.headX = hx;
    this.headLift = hy;
    this.headY = y;
    const lagZ = clamp(this.headVx * 0.5, -0.9, 0.9) * mix(0.4, 1, m);
    const lagX = clamp(-this.headVy * 0.22, -0.7, 0.7) * mix(0.4, 1, m);
    const sway = 0.035 * Math.sin(t * 1.3) * m;
    this.sAz.v += fx.kick;
    // clamped so the star can whip about but never dips into the head
    P.stemA.rotation.set(
      clamp(this.sAx.step(o.lean * 0.45 + lagX * 0.6, dt), -0.45, 0.45),
      0,
      clamp(this.sAz.step(o.bend * 0.42 + lagZ * 0.7 + sway - roll * 0.5, dt), -0.7, 0.7),
    );
    P.stemB.rotation.set(
      clamp(this.sBx.step(o.lean * 0.6 + lagX, dt), -0.6, 0.6),
      0,
      clamp(this.sBz.step(o.bend * 0.6 + lagZ + sway * 1.5, dt), -0.95, 0.95),
    );

    // the star
    const glow = Math.max(0.02, o.glow * fx.glow);
    this.spinAngle += dt * o.spin * mix(0.35, 1, m);
    P.star.rotation.z = -this.spinAngle;
    // keep it facing the viewer however the stem hangs
    P.flair.rotation.set(-(P.stemA.rotation.x + P.stemB.rotation.x) * 0.7, 0, -(P.stemA.rotation.z + P.stemB.rotation.z) * 0.85);
    P.star.scale.setScalar(o.star * (1 + 0.035 * Math.sin(t * 2.1) * m));
    this.cTmp.copy(this.cEmber).lerp(this.cHot, sat((glow - 0.12) / 0.75));
    P.glow.color.copy(this.cTmp).multiplyScalar(0.55 + 2.0 * Math.min(glow, 3.2));
    // ease the light off as the star swings close to the head, so it warms the surface without burning a hot spot
    this.light.getWorldPosition(this.v1);
    const near = this.v1.distanceTo(P.body.localToWorld(this.v2.set(0, BODY_TOP - S.bodyY0, 0.05)));
    this.light.intensity = 0.3 * Math.pow(Math.min(glow, 1.7), 1.3) * Math.min(1, (near / 0.3) ** 2);
    this.glowOut = glow;
    P.petals.visible = this.level >= 3;
    if (P.petals.visible) P.petals.scale.setScalar(0.72 + 0.28 * sat((this.level - 3) / 3));

    // cursor
    const zone = this.drag.active ? this.drag.zone : this.over;
    this.cursor = !zone ? '' : this.drag.active ? 'grabbing' : zone === 'body' ? 'pointer' : 'grab';
  }
}
