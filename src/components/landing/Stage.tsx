'use client';

/**
 * The stage behind the landing page: one fixed canvas, one continuous take. Mochi never leaves the
 * middle of the world; the page it reads slides underneath and the camera moves round it, which
 * keeps its shadows, its pointer maths and its particles exactly as they are in the app.
 *
 * The body and the behaviour are the app's own (sparkParts, sparkBrain, sparkExtras). This file
 * only adds what a film needs: a camera, a cold open, the page on the desk and a place to stand.
 */
import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { SparkBrain, type TeacherMood, type Zone } from '../teacher/sparkBrain';
import { SparkExtras, SparkFloor } from '../teacher/sparkExtras';
import { SPEC, buildSpark } from '../teacher/sparkParts';
import { buildSheet, type Sheet } from './deskSheet';
import { FOV, clamp, film, lerp, macroShot, makeFrame, smooth, span, type Shot } from './film';
import { sound } from './sound';
import { deed, lp } from './store';

// fiber 9 still builds a THREE.Clock, and three 0.187 logs a deprecation notice for it on every
// Canvas. Nothing here uses that clock, so that one line is dropped and the rest passes through.
const earlier = THREE.getConsoleFunction() as ((type: 'log' | 'warn' | 'error', message: string, ...rest: unknown[]) => void) | null;
THREE.setConsoleFunction((type: 'log' | 'warn' | 'error', message: string, ...rest: unknown[]) => {
  if (type === 'warn' && message.startsWith('THREE.Clock:')) return;
  if (earlier) earlier(type, message, ...rest);
  else console[type](message, ...rest);
});

const FACE = new THREE.Plane(new THREE.Vector3(0, 0, 1), -SPEC.bodyC);
const CHEST = new THREE.Vector3(0, 0.8, 0);
const RAD = Math.PI / 180;

/** The cold open, in seconds. */
const OPEN = { spark: 0.55, pull: [1.05, 3.9], lights: [2.35, 3.7], wake: 2.95, end: 4.5 };
const LIGHTS = { hemi: 0.36, key: 2.15, rimA: 2.2, rimB: 1.5, env: 0.42 };

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(hash(i), hash(i + 1), f * f * (3 - 2 * f));
};

/** Dust in the air round Mochi. It is only seen where the sprout's light catches it. */
function buildMotes(): { points: THREE.Points; uniforms: { uTime: THREE.IUniform<number>; uLight: THREE.IUniform<THREE.Vector4>; uSize: THREE.IUniform<number> }; dispose: () => void } {
  const N = 110;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (hash(i * 3.1 + 1) - 0.5) * 5.2;
    pos[i * 3 + 1] = 0.15 + hash(i * 5.7 + 2) * 2.5;
    pos[i * 3 + 2] = (hash(i * 7.3 + 3) - 0.5) * 3.6 + 0.3;
    seed[i] = hash(i * 11.9 + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 }, uLight: { value: new THREE.Vector4(0, 1.5, 0, 1) }, uSize: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform vec4 uLight;
      uniform float uSize;
      varying float vA;
      void main() {
        vec3 p = position;
        float t = uTime * (0.05 + aSeed * 0.06);
        p.x += 0.35 * sin(t * 2.1 + aSeed * 40.0);
        p.y += 0.3 * sin(t * 1.3 + aSeed * 17.0) + 0.12 * sin(t * 4.0 + aSeed * 9.0);
        p.z += 0.3 * cos(t * 1.7 + aSeed * 23.0);
        float d = distance(p, uLight.xyz);
        vA = uLight.w * (0.25 + 0.75 * aSeed) / (1.0 + d * d * 2.6);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(1.5, uSize * (0.5 + aSeed) * 0.06 / -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, r);
        gl_FragColor = vec4(vec3(1.0, 0.62, 0.36) * 1.5, a * a * vA * 0.7);
      }`,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 2;
  return { points, uniforms, dispose: () => (g.dispose(), m.dispose()) };
}

function World({ onFirstFrame, onSlow }: { onFirstFrame: () => void; onSlow: () => void }): JSX.Element {
  const parts = useMemo(() => buildSpark(), []);
  const brain = useMemo(() => new SparkBrain(parts), [parts]);
  const extras = useMemo(() => new SparkExtras(parts), [parts]);
  const floor = useMemo(() => new SparkFloor(), []);
  const hopper = useMemo(() => new THREE.Group(), []);
  const lamp = useMemo(() => new THREE.PointLight('#ff9a5c', 0, 3.6, 2), []);
  const frame = useMemo(() => makeFrame(), []);
  const motes = useMemo(() => buildMotes(), []);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  const sheet = useRef<Sheet | null>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const rimA = useRef<THREE.DirectionalLight>(null);
  const rimB = useRef<THREE.DirectionalLight>(null);

  const st = useRef({
    t: 0,
    open: 0, // seconds into the cold open
    opened: false,
    first: true,
    mood: '' as TeacherMood | '',
    level: 0,
    // where Mochi stands on the page, and the hop that takes it there
    x: 0,
    z: 0,
    fromX: 0,
    fromZ: 0,
    toX: 0,
    toZ: 0,
    hop: 1,
    hopLen: 0.3,
    hopTall: 0.3,
    step: 0,
    squash: 0,
    squashV: 0,
    lean: 0,
    turn: 0,
    lights: 0,
    happyUntil: 0,
    slowFor: 0,
    frames: 0,
    after: 0,
    cursor: '',
    // the backflip in the maker section: its clock (-1 when not flipping) and the last request seen
    tau: -1,
    flipAt: 0,
    // what has already been heard, so each moment of the film sounds once
    heard: { at: 0, typed: 0, dots: Array.from({ length: 12 }, () => 0), verdict: 0, marks: 0, cleared: false, lit: false, woke: false, snore: 0 },
  });
  const zone = useRef<Zone | null>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const press = useRef<{ zone: Zone; at: number; moved: number } | null>(null);
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), hit: new THREE.Vector3(), local: new THREE.Vector3(), ndc: new THREE.Vector2() }), []);
  const lens = useMemo<Shot>(() => ({ x: 0, y: 0, z: 0, d: 8, pitch: 5, yaw: 0, cx: 0.5, cy: 0.5 }), []);
  const ray = useMemo(() => new THREE.Raycaster(), []);

  useEffect(() => {
    hopper.add(parts.root);
    lamp.position.set(0, 0.05, 0.16);
    parts.flair.add(lamp);
    brain.emit = extras.emit;
    brain.onPet = () => {
      st.current.happyUntil = st.current.t + 2.4;
      sound('purr', 0.9);
      deed('pet');
    };
    let alive = true;
    buildSheet().then((s) => {
      if (!alive) return s.dispose();
      sheet.current = s;
      scene.add(s.group);
    });
    return () => {
      alive = false;
      if (sheet.current) {
        scene.remove(sheet.current.group);
        sheet.current.dispose();
        sheet.current = null;
      }
      parts.flair.remove(lamp);
      motes.dispose();
      extras.dispose();
      floor.dispose();
      parts.dispose();
    };
  }, [brain, extras, floor, hopper, lamp, motes, parts, scene]);

  // pointer bookkeeping that has to survive the pointer leaving Mochi mid-gesture
  useEffect(() => {
    const el = gl.domElement;
    const move = () => (zone.current = null);
    const up = () => {
      const p = press.current;
      if (p) {
        // a quick tap anywhere on Mochi is a poke, its face included
        if (p.zone !== 'sprout' && p.moved < 7 && st.current.t - p.at < 0.35) {
          if (p.zone === 'head') {
            brain.release();
            brain.press('body');
          }
          sound('poke', 0.9);
          deed('poke');
          if (lp.did.poke % 3 === 0) window.setTimeout(() => sound('nervous', 0.6), 160);
        }
        else if (p.zone === 'body' && p.moved > 36) deed('drag');
        press.current = null;
      }
      brain.release();
    };
    const leave = () => {
      last.current = null;
      zone.current = null;
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.style.cursor = '';
    };
  }, [brain, gl]);

  const zoneOf = (e: ThreeEvent<PointerEvent>): Zone => {
    const name = e.object.name;
    if (name.startsWith('Star') || name.startsWith('Stem')) return 'sprout';
    parts.body.worldToLocal(v.local.copy(e.point));
    return v.local.y + SPEC.bodyY0 > SPEC.headY ? 'head' : 'body';
  };

  const handlers = {
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      zone.current = zoneOf(e);
      brain.hover(zone.current);
      const { clientX, clientY } = e.nativeEvent;
      if (last.current) {
        const dx = clientX - last.current.x;
        const dy = clientY - last.current.y;
        const cam = e.camera as THREE.PerspectiveCamera;
        // pixels to world units at Mochi's distance
        const k = (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(CHEST)) / gl.domElement.clientHeight;
        brain.stroke(dx * k, -dy * k, Math.hypot(dx, dy));
        if (press.current) press.current.moved += Math.hypot(dx, dy);
      }
      last.current = { x: clientX, y: clientY };
    },
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      (e.target as Element).setPointerCapture(e.pointerId);
      last.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
      const z = zoneOf(e);
      press.current = { zone: z, at: st.current.t, moved: 0 };
      // a touch wakes it
      if (lp.asleep) {
        lp.asleep = false;
        lp.listeners.forEach((fn) => fn());
      }
      brain.press(z);
    },
    onPointerUp: (e: ThreeEvent<PointerEvent>) => {
      const el = e.target as Element;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    },
  };

  useFrame((state, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.05);
    s.t += dt;
    const cam = state.camera as THREE.PerspectiveCamera;
    const { width, height } = state.size;
    const reduced = lp.reduced;

    // ---- the cold open runs on the clock; any scroll hurries it along
    if (!s.opened) {
      if (s.first && (reduced || window.scrollY > 24)) s.open = OPEN.end;
      s.open += dt * (lp.s > 0.02 ? 5 : 1);
      if (s.open >= OPEN.end) {
        s.open = OPEN.end;
        s.opened = true;
      }
    }
    const open = s.open;
    lp.intro = open / OPEN.end;

    const f = film(lp.s, lp.after, lp.layout, width / Math.max(1, height), frame);

    // ---- what the film sounds like: each moment once, and only while the story moves forward
    const h = s.heard;
    const typed = f.reveal.reduce((a, n) => a + n, 0);
    const marks = (f.marks[0] > 0.04 ? 1 : 0) + (f.marks[1] > 0.04 ? 1 : 0) + (f.marks[2] > 0.04 ? 1 : 0);
    const cleared = f.select[1] > 0.5;
    if (s.opened && lp.s > h.at && lp.s - h.at < 0.3 && !lp.exit) {
      if (typed > h.typed) sound('type', 0.5, f.caret.who === 'mochi' ? 1.2 : 1);
      if (marks > h.marks) sound('card', 0.45, 1 + 0.08 * marks);
      if (cleared && !h.cleared) sound('whoosh', 0.4, 1.25);
      for (let i = 0; i < f.dots.length; i++) {
        if (f.dots[i] === h.dots[i] || f.dots[i] < 2) continue;
        if (f.dots[i] === 3) sound('slow', 0.8);
        else if (i < f.dots.length - 1) sound('tick', 0.45, 0.9 + 0.035 * i);
      }
      if (f.verdict === 2 && h.verdict !== 2) sound('allPass', 0.75);
    }
    h.at = lp.s;
    h.typed = typed;
    h.marks = marks;
    h.cleared = cleared;
    h.verdict = f.verdict;
    for (let i = 0; i < f.dots.length; i++) h.dots[i] = f.dots[i];
    if (!h.lit && open >= OPEN.spark && open < OPEN.end) sound('whoosh', 0.5, 0.62);
    if (!h.woke && open >= OPEN.wake && open < OPEN.end) sound('hint', 0.45);
    h.lit = open >= OPEN.spark;
    h.woke = open >= OPEN.wake;

    // ---- where Mochi stands
    if (s.first || reduced) {
      s.x = f.mx;
      s.z = f.mz;
      s.toX = f.mx;
      s.toZ = f.mz;
      s.hop = 1;
    }
    let lift = 0;
    const far = Math.hypot(f.mx - s.toX, f.mz - s.toZ);
    const shuffling = f.shuffle && Math.abs(f.mz - s.z) < 0.06 && Math.abs(f.mx - s.x) < 1.4 && s.hop >= 1;
    if (shuffling) {
      // along a line it shuffles: small quick steps that keep up with the caret
      const dx = (f.mx - s.x) * (1 - Math.exp(-dt * 9));
      s.x += dx;
      s.toX = s.x;
      s.toZ = s.z = f.mz;
      s.step += Math.abs(dx) * 11;
      lift = 0.034 * Math.abs(Math.sin(s.step)) * clamp(Math.abs(f.mx - s.x) * 6);
      s.lean += (clamp(-dx * 7, -0.12, 0.12) - s.lean) * (1 - Math.exp(-dt * 10));
    } else {
      if (s.hop < 1) {
        // a new target mid-air bends the hop toward it
        s.toX = f.mx;
        s.toZ = f.mz;
      } else if (far > 0.03) {
        // anywhere else is a hop
        const gap = Math.hypot(f.mx - s.x, f.mz - s.z);
        s.fromX = s.x;
        s.fromZ = s.z;
        s.toX = f.mx;
        s.toZ = f.mz;
        s.hop = 0;
        s.hopLen = clamp(0.25 + 0.04 * gap, 0.25, 0.5);
        s.hopTall = clamp(0.2 + 0.07 * gap, 0.2, 0.62);
      }
      if (s.hop < 1) {
        s.hop = Math.min(1, s.hop + dt / s.hopLen);
        const u = smooth(s.hop);
        s.x = lerp(s.fromX, s.toX, u);
        s.z = lerp(s.fromZ, s.toZ, u);
        lift = s.hopTall * 4 * s.hop * (1 - s.hop);
        if (s.hop >= 1) {
          // landing: a squash, and the sprout whips
          s.squashV += 2.6;
          if (!press.current) {
            brain.press('sprout');
            brain.release();
          }
        }
      }
      s.lean += (0 - s.lean) * (1 - Math.exp(-dt * 10));
    }
    // the backflip: crouch, launch, time all but stops at the top while the sprout paints the
    // name, then it snaps back for the landing. `tau` runs 0..1; at the top it runs ~18x slower.
    const fl = lp.flip;
    if (fl.at && fl.at !== s.flipAt) {
      s.flipAt = fl.at;
      s.tau = reduced ? -1 : 0;
    }
    let flipRot = 0;
    let bullet = 0;
    if (s.tau >= 0) {
      const tau = s.tau;
      bullet = smooth(span(tau, 0.5, 0.56)) * (1 - smooth(span(tau, 0.7, 0.75)));
      const before = tau;
      s.tau += (dt / 1.05) * lerp(1, 0.055, bullet);
      if (tau < 0.26) {
        // the crouch: down into the floor, gathering itself
        s.squash = lerp(s.squash, 0.2, 1 - Math.exp(-dt * 18));
        s.squashV = 0;
      } else {
        const a = clamp((tau - 0.26) / 0.74);
        lift += 1.75 * 4 * a * (1 - a);
        flipRot = -Math.PI * 2 * (a < 0.5 ? 0.5 * Math.pow(2 * a, 1.6) : 1 - 0.5 * Math.pow(2 - 2 * a, 1.6));
        if (before < 0.26) {
          s.squashV -= 7;
          sound('whoosh', 0.5, 0.8);
        }
        if (before < 0.53 && s.tau >= 0.53) sound('hint', 0.55, 0.7);
      }
      if (s.tau >= 1) {
        s.tau = -1;
        s.squashV += 6.5;
        s.happyUntil = s.t + 2.6;
        fl.landed = performance.now();
        sound('click', 1, 0.42);
        sound('allPass', 0.6);
        if (!press.current) {
          brain.press('sprout');
          brain.release();
        }
      }
    }
    fl.tau = s.tau;
    fl.bullet = bullet;
    fl.paint = s.tau < 0 ? (fl.landed > fl.at ? 1 : 0) : clamp((s.tau - 0.52) / 0.2);

    // squash on landing, stretch in the air
    const airborne = Math.max(s.hop < 1 ? Math.sin(Math.PI * s.hop) : 0, s.tau > 0.26 ? Math.sin(Math.PI * clamp((s.tau - 0.26) / 0.74)) : 0);
    s.squashV += (-170 * (s.squash + 0.07 * airborne) - 15 * s.squashV) * dt;
    s.squash += s.squashV * dt;
    const sq = reduced ? 0 : clamp(s.squash, -0.2, 0.22);
    // the flip turns about Mochi's middle, not its feet
    const MID = 0.55;
    hopper.position.y = reduced ? 0 : lift + MID - MID * Math.cos(flipRot);
    hopper.position.z = reduced ? 0 : -MID * Math.sin(flipRot);
    hopper.rotation.x = reduced ? 0 : flipRot;
    hopper.scale.set(1 + sq * 0.55, 1 - sq, 1 + sq * 0.55);
    hopper.rotation.z = reduced ? 0 : s.lean;
    const turn = f.turn;
    s.turn += (turn - s.turn) * (s.first || reduced ? 1 : 1 - Math.exp(-dt * 6));
    hopper.rotation.y = s.turn;

    // ---- the room's light: dark until the sprout has been seen, low again when Mochi sleeps
    const up = smooth(span(open, OPEN.lights[0], OPEN.lights[1]));
    const leaving = lp.exit > 0 ? smooth(clamp((performance.now() - lp.exit) / 800)) : 0;
    const sleeping = lp.asleep && s.opened && !lp.exit;
    s.lights += ((sleeping ? 0.2 : up * (1 - 0.6 * leaving)) - s.lights) * (s.first || reduced ? 1 : 1 - Math.exp(-dt * (sleeping ? 2.2 : 5)));
    const L = s.lights;
    if (hemi.current) hemi.current.intensity = LIGHTS.hemi * L;
    if (key.current) key.current.intensity = LIGHTS.key * L;
    if (rimA.current) rimA.current.intensity = LIGHTS.rimA * L;
    if (rimB.current) rimB.current.intensity = LIGHTS.rimB * L;
    scene.environmentIntensity = LIGHTS.env * L;
    lp.lights = L;

    // ---- how it feels
    const mood: TeacherMood = lp.exit ? 'celebrate' : open < OPEN.wake || sleeping ? 'sleep' : s.t < s.happyUntil ? 'happy' : open < OPEN.end ? 'idle' : s.tau >= 0 ? 'celebrate' : f.mood;
    if (mood !== s.mood) {
      if (s.mood === '') brain.prime(mood);
      else brain.setMood(mood);
      s.mood = mood;
    }
    lp.snoring = mood === 'sleep' && open > 1.5;
    if (lp.snoring && s.opened && s.t > h.snore) {
      sound('snore', 0.7);
      h.snore = s.t + 3.6;
    }
    if (lp.level !== s.level) {
      s.level = lp.level;
      brain.setLevel(s.level);
    }
    brain.setReducedMotion(reduced);

    // ---- what it watches: the visitor's pointer while it moves, the work otherwise
    const now = performance.now();
    const live = now - lp.moved < 2600;
    if (live || !f.gaze) {
      ray.setFromCamera(v.ndc.set(lp.px, lp.py), cam);
      const p = ray.ray.intersectPlane(FACE, v.hit);
      if (p) brain.pointerAt(p.x, p.y, now - lp.moved < 60000);
    } else {
      const flick = s.t % 0.2 < 0.1 ? 0.006 : -0.006; // keeps the gaze held
      brain.pointerAt(clamp(f.gx - s.x, -1.6, 1.6) + flick, 0.28 - clamp((f.gz - s.z) * 0.2, -0.2, 0.3), true);
    }
    brain.hover(zone.current);
    brain.update(delta);

    // ---- the sprout catches before anything else does
    let burn = 1;
    let size = 1;
    if (open < OPEN.lights[1]) {
      const lit = smooth(span(open, OPEN.spark, OPEN.spark + 0.5));
      const sputter = open < OPEN.spark + 0.55 ? 0.35 + 0.65 * noise(open * 26) : 1;
      const flare = 1.6 * Math.exp(-Math.max(0, open - OPEN.spark - 0.5) * 2.4) * step01(open, OPEN.spark + 0.42);
      burn = lerp(lit * sputter * (3.1 + flare * 2.2), 1, up);
      size = lerp(0.02 + 0.98 * smooth(span(open, OPEN.spark, OPEN.spark + 0.34)), 1, up);
    } else if (sleeping) burn = 1 + 2.4 * (1 - L);
    parts.glow.color.multiplyScalar(burn);
    parts.star.scale.multiplyScalar(size);
    const glow = brain.glowOut;
    // in the dark the sprout is the lamp: it lights the head under it
    lamp.intensity = (1 - L) * Math.min(2.4, glow * burn) * 0.42;

    extras.update(dt, s.level, glow);
    floor.update(parts, glow);

    // ---- the camera: the film's shot, or the pull back from the sprout
    parts.star.getWorldPosition(v.a);
    const pull = smooth(span(open, OPEN.pull[0], OPEN.pull[1]));
    // the page slides under Mochi, so every page coordinate is taken relative to where it stands
    lens.x = f.shot.x - s.x;
    lens.y = f.shot.y;
    lens.z = f.shot.z - s.z;
    lens.d = f.shot.d;
    lens.pitch = f.shot.pitch;
    lens.yaw = f.shot.yaw;
    lens.cx = f.shot.cx;
    lens.cy = f.shot.cy;
    if (pull < 1) {
      const m = macroShot(lp.layout, width / Math.max(1, height));
      lens.x = lerp(v.a.x, lens.x, pull);
      lens.y = lerp(v.a.y, lens.y, pull);
      lens.z = lerp(v.a.z, lens.z, pull);
      // slow to leave the light, then away
      lens.d = lerp(m.d, lens.d, Math.pow(pull, 1.5));
      lens.pitch = lerp(m.pitch, lens.pitch, pull);
      lens.yaw = lerp(m.yaw, lens.yaw, pull);
      lens.cx = lerp(m.cx, lens.cx, pull);
      lens.cy = lerp(m.cy, lens.cy, pull);
    }
    // bullet time: the camera swings round and in while Mochi hangs at the top, then back
    if (bullet > 0) {
      lens.yaw += 38 * bullet;
      lens.pitch -= 10 * bullet;
      lens.d *= 1 - 0.22 * bullet;
    }
    // follow it up a little, so it rises in the frame without leaving it
    if (s.tau >= 0) lens.y += lift * 0.12;
    if (leaving > 0) {
      // the way out: the lens closes on the sprout, wherever Mochi is
      lens.x = lerp(lens.x, v.a.x, leaving);
      lens.y = lerp(lens.y, v.a.y, leaving);
      lens.z = lerp(lens.z, v.a.z, leaving);
      lens.d *= 1 - 0.24 * leaving;
      lens.cx = lerp(lens.cx, 0.5, leaving);
      lens.cy = lerp(lens.cy, 0.5, leaving);
    }
    const shotNow = lens;
    const drift = reduced || lp.layout === 'phone' ? 0 : 1 - leaving;
    const yaw = (shotNow.yaw + lp.px * 1.5 * drift) * RAD;
    const pitch = (shotNow.pitch - lp.py * 0.9 * drift) * RAD;
    const tx = shotNow.x;
    const tz = shotNow.z;
    v.b.set(tx, shotNow.y, tz);
    cam.position.set(tx + Math.sin(yaw) * Math.cos(pitch) * shotNow.d, shotNow.y + Math.sin(pitch) * shotNow.d, tz + Math.cos(yaw) * Math.cos(pitch) * shotNow.d);
    cam.lookAt(v.b);
    cam.setViewOffset(width, height, -(shotNow.cx - 0.5) * width, -(shotNow.cy - 0.5) * height, width, height);
    cam.updateMatrixWorld();

    // ---- the page on the desk
    if (sheet.current) {
      sheet.current.group.position.set(-s.x, 0, -s.z);
      sheet.current.update(f, v.a.x + s.x, v.a.z + s.z, Math.min(1.8, glow) * L, s.t, dt);
    }

    motes.uniforms.uTime.value = reduced ? 0 : s.t;
    motes.uniforms.uLight.value.set(v.a.x, v.a.y, v.a.z, Math.min(1.6, glow * burn) * (0.35 + 0.65 * L));
    motes.uniforms.uSize.value = height * state.viewport.dpr;

    // ---- tell the page where the light is
    v.a.project(cam);
    lp.starX = (v.a.x * 0.5 + 0.5) * width;
    lp.starY = (-v.a.y * 0.5 + 0.5) * height;
    lp.glow = Math.min(1.6, glow) * L;
    v.a.set(0, 0, 0).project(cam);
    lp.footX = (v.a.x * 0.5 + 0.5) * width;
    lp.footY = (-v.a.y * 0.5 + 0.5) * height;
    v.a.set(0, 1, 0).project(cam);
    lp.unit = Math.max(1, lp.footY - (-v.a.y * 0.5 + 0.5) * height);

    if (brain.cursor !== s.cursor) {
      s.cursor = brain.cursor;
      gl.domElement.style.cursor = brain.cursor;
    }

    // ---- housekeeping
    if (s.first) {
      s.first = false;
      onFirstFrame();
    }
    if (s.opened && s.frames < 240) {
      s.frames += 1;
      if (s.frames > 30) s.slowFor += delta;
      if (s.frames === 240 && s.slowFor / 210 > 1 / 40) onSlow();
    }
  }, -1);

  return (
    <>
      <hemisphereLight ref={hemi} args={['#6e5a4e', '#3a1508', 0]} />
      <directionalLight
        ref={key}
        position={[-2.4, 3.8, 3.2]}
        intensity={0}
        color="#fff0e0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-radius={7}
        shadow-blurSamples={16}
        shadow-camera-left={-1.9}
        shadow-camera-right={1.9}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-1.4}
        shadow-camera-near={1}
        shadow-camera-far={10}
      />
      {/* rims: they draw the silhouette out of the dark page */}
      <directionalLight ref={rimA} position={[2.8, 2.4, -3.2]} intensity={0} color="#ffd2b0" />
      <directionalLight ref={rimB} position={[-3, 1.4, -2.6]} intensity={0} color="#ffd9c2" />
      <Environment resolution={64} frames={1} environmentIntensity={0}>
        <color attach="background" args={['#0a0807']} />
        <Lightformer form="rect" intensity={3.2} color="#fff3e6" position={[-3, 4, 3]} scale={[5, 3, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={1.1} color="#ffd8bf" position={[4, 1.5, 2]} scale={[2, 4, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="circle" intensity={2.2} color="#ffe9d6" position={[1.5, 3.5, -4]} scale={3} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={0.5} color="#d97757" position={[0, -2, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
      </Environment>
      <primitive object={hopper} {...handlers} />
      <primitive object={extras.group} />
      <primitive object={floor.mesh} />
      <primitive object={motes.points} />
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.2} intensity={0.95} radius={0.74} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
}

const step01 = (x: number, edge: number) => (x >= edge ? 1 : 0);

export interface StageProps {
  onReady: () => void;
}

export default function Stage({ onReady }: StageProps): JSX.Element {
  const [dpr, setDpr] = useState(() => Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 1.75));
  return (
    <Canvas
      dpr={dpr}
      shadows="variance"
      gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 1.2, 8] }}
      style={{ background: 'transparent', touchAction: 'pan-y' }}
      aria-label="Mochi, a small orange character with a glowing sprout. You can pet it, poke it or drag it."
      role="img"
    >
      <World onFirstFrame={onReady} onSlow={() => setDpr((d) => Math.max(1, d - 0.5))} />
    </Canvas>
  );
}
