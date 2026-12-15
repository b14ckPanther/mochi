/**
 * Mochi's body, built from code: geometry, baked shading, materials and the node tree.
 *
 * Space: x = viewer's right, y = up, z = toward the viewer, 1 unit is about the body height.
 * "L" and "R" are screen sides when Mochi faces the camera (L = viewer's left = -x).
 *
 * Node tree (every pivot sits where the part hinges):
 *   root                 on the ground
 *     footL, footR       pivot at the ankle
 *     body               pivot at the bottom centre, morph: Bulge
 *       armL, armR       pivot at the shoulder
 *       eyeL, eyeR       pivot at the eye centre, morphs: Chevron, Arc, Round, Swirl
 *       mouth            morph: Laugh
 *       sweat
 *       stemA > stemB > star > petals     the sprout
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SPEC = {
  bodyY0: 0.13, // underside of the body
  bodyYc: 0.54, // widest point, kept low so it sits heavy
  bodyA: 0.6, // half width
  bodyC: 0.47, // half depth
  bodyBt: 0.56, // half height above the widest point
  bodyBb: 0.41, // half height below it
  bodyNh: 3.0, // squareness in plan view
  bodyMt: 2.35, // squareness of the top profile
  bodyMb: 3.2, // squareness of the bottom profile
  bodyTaper: 0.07,
  footX: 0.26,
  footY: 0.085,
  footZ: 0.15,
  ankleY: 0.15,
  armX: 0.565,
  armY: 0.5,
  armZ: 0.03,
  armReach: 0.105,
  eyeX: 0.2,
  eyeY: 0.6,
  eyeLen: 0.235,
  eyeR: 0.041,
  mouthY: 0.415,
  stemA: 0.11,
  stemB: 0.1,
  starR: 0.13,
  headY: 0.76, // above this height a touch counts as the head
} as const;

export const STEM_Y = SPEC.bodyYc + SPEC.bodyBt - 0.008;
export const BODY_TOP = SPEC.bodyYc + SPEC.bodyBt;

export const COLORS = {
  orange: '#D97757',
  orangeDeep: '#B9593A',
  ink: '#1A1A1A',
  bone: '#F3E9DC',
  hot: '#FFA45E',
  ember: '#B5522C',
} as const;

/** How much the Bulge morph swells the body at a given height (world y at rest). */
export function bulgeAt(y: number): number {
  const yn = (y - SPEC.bodyYc) / (y >= SPEC.bodyYc ? SPEC.bodyBt : SPEC.bodyBb);
  return 0.15 * Math.exp(-(((yn + 0.25) / 0.6) ** 2));
}

/** Front surface of the body at (x, y), y measured from the ground at rest. */
export function bodySurfaceZ(x: number, y: number): number {
  const top = y >= SPEC.bodyYc;
  const yn = (y - SPEC.bodyYc) / (top ? SPEC.bodyBt : SPEC.bodyBb);
  const m = top ? SPEC.bodyMt : SPEC.bodyMb;
  const rho = Math.max(0, 1 - Math.abs(yn) ** m) ** (1 / m);
  const k = 1 - SPEC.bodyTaper * yn;
  const w = SPEC.bodyA * k * rho;
  if (w <= 1e-6 || Math.abs(x) >= w) return 0;
  return SPEC.bodyC * k * rho * (1 - Math.abs(x / w) ** SPEC.bodyNh) ** (1 / SPEC.bodyNh);
}

function bodyField(x: number, y: number, z: number): number {
  const top = y >= SPEC.bodyYc;
  const yn = (y - SPEC.bodyYc) / (top ? SPEC.bodyBt : SPEC.bodyBb);
  const k = Math.max(0.2, 1 - SPEC.bodyTaper * yn);
  const h = (Math.abs(x / (SPEC.bodyA * k)) ** SPEC.bodyNh + Math.abs(z / (SPEC.bodyC * k)) ** SPEC.bodyNh) ** (1 / SPEC.bodyNh);
  const m = top ? SPEC.bodyMt : SPEC.bodyMb;
  return h ** m + Math.abs(yn) ** m;
}

// ------------------------------------------------------------------ geometry

/** Unit directions on a welded, equal-angle cube grid: even topology, no poles. */
function quadSphere(n: number): { dirs: THREE.Vector3[]; index: number[] } {
  const lookup = new Map<string, number>();
  const dirs: THREE.Vector3[] = [];
  const index: number[] = [];
  const warp = (t: number) => Math.tan((t * Math.PI) / 4);
  const vid = (p: number[]) => {
    const key = p.map((c) => Math.round(c * 1e5)).join(',');
    let id = lookup.get(key);
    if (id === undefined) {
      id = dirs.length;
      lookup.set(key, id);
      dirs.push(new THREE.Vector3(p[0], p[1], p[2]).normalize());
    }
    return id;
  };
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [-1, 1]) {
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          const q: number[] = [];
          for (const [da, db] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            const p = [0, 0, 0];
            p[axis] = sign;
            p[(axis + 1) % 3] = warp(-1 + (2 * (a + da)) / n);
            p[(axis + 2) % 3] = warp(-1 + (2 * (b + db)) / n);
            q.push(vid(p));
          }
          if (sign < 0) q.reverse();
          index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        }
      }
    }
  }
  return { dirs, index };
}

/** Superellipsoid with separate top and bottom profiles, centred on its widest point. */
function blob(n: number, a: number, bt: number, bb: number, c: number, nh: number, mt: number, mb: number, taper = 0): THREE.BufferGeometry {
  const field = (x: number, y: number, z: number) => {
    const top = y >= 0;
    const yn = y / (top ? bt : bb);
    const k = Math.max(0.2, 1 - taper * yn);
    const h = (Math.abs(x / (a * k)) ** nh + Math.abs(z / (c * k)) ** nh) ** (1 / nh);
    const m = top ? mt : mb;
    return h ** m + Math.abs(yn) ** m;
  };
  const { dirs, index } = quadSphere(n);
  const pos = new Float32Array(dirs.length * 3);
  dirs.forEach((d, i) => {
    let lo = 0;
    let hi = 3;
    for (let it = 0; it < 40; it++) {
      const mid = (lo + hi) / 2;
      if (field(d.x * mid, d.y * mid, d.z * mid) < 1) lo = mid;
      else hi = mid;
    }
    pos.set([d.x * lo, d.y * lo, d.z * lo], i * 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Tapered capsule along +y: a sphere of r0 centred at 0 and one of r1 centred at `length`. */
function capsule(r0: number, r1: number, length: number, seg = 14, cap = 5): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let j = 0; j <= cap; j++) {
    const ph = -Math.PI / 2 + ((Math.PI / 2) * j) / cap;
    pts.push(new THREE.Vector2(Math.max(r0 * Math.cos(ph), 0), r0 * Math.sin(ph)));
  }
  for (let j = 0; j <= cap; j++) {
    const ph = ((Math.PI / 2) * j) / cap;
    pts.push(new THREE.Vector2(Math.max(r1 * Math.cos(ph), 0), length + r1 * Math.sin(ph)));
  }
  return new THREE.LatheGeometry(pts, seg);
}

// ---- eyes: one soft stroke, five shapes that share a topology so they can morph

export type EyeKind = 'Bar' | 'Chevron' | 'Arc' | 'Round' | 'Swirl';
export const EYE_MORPHS = ['Chevron', 'Arc', 'Round', 'Swirl'] as const;
const EYE_K = 49;
const EYE_M = 10;

function eyeCentre(kind: EyeKind, u: number): { x: number; y: number; r: number; cap: number; depth: number } {
  const R = SPEC.eyeR;
  switch (kind) {
    case 'Bar':
      return { x: 0, y: (u * SPEC.eyeLen) / 2, r: R, cap: R / (SPEC.eyeLen / 2), depth: 0.58 };
    case 'Chevron': {
      // ">" with the tip toward +x and a softened corner
      const half = 0.14;
      const phi = (52 * Math.PI) / 180;
      const soft = 0.1;
      const t = (Math.sqrt(u * u + soft * soft) - soft) / (Math.sqrt(1 + soft * soft) - soft);
      const x0 = (half * Math.sin(phi)) / 2;
      return { x: x0 - t * half * Math.sin(phi), y: u * half * Math.cos(phi), r: R * 0.92, cap: 0.27, depth: 0.58 };
    }
    case 'Arc': {
      // ")" bulging toward +x
      const span = (64 * Math.PI) / 180;
      const rc = 0.108;
      const th = u * span;
      return { x: rc * Math.cos(th) - (rc * (1 + Math.cos(span))) / 2, y: rc * Math.sin(th), r: R * 0.9, cap: 0.31, depth: 0.58 };
    }
    case 'Round':
      return { x: 0, y: u * 0.072, r: 0.066, cap: 0.917, depth: 0.36 };
    case 'Swirl': {
      const f = (u + 1) / 2;
      const th = f * Math.PI * 2 * 1.55 + Math.PI / 2;
      const rad = 0.012 + 0.078 * f;
      return { x: rad * Math.cos(th), y: rad * Math.sin(th), r: 0.019, cap: 0.08, depth: 0.9 };
    }
  }
}

function eyePositions(kind: EyeKind, mirror: boolean): Float32Array {
  const out = new Float32Array((EYE_K * EYE_M + 2) * 3);
  const pts = Array.from({ length: EYE_K }, (_, k) => eyeCentre(kind, -1 + (2 * k) / (EYE_K - 1)));
  const sx = mirror ? -1 : 1;
  for (let k = 0; k < EYE_K; k++) {
    const u = -1 + (2 * k) / (EYE_K - 1);
    const p = pts[k];
    const a = pts[Math.max(k - 1, 0)];
    const b = pts[Math.min(k + 1, EYE_K - 1)];
    let tx = b.x - a.x;
    let ty = b.y - a.y;
    const ln = Math.hypot(tx, ty) || 1;
    tx /= ln;
    ty /= ln;
    const over = Math.abs(u) - (1 - p.cap);
    const r = Math.max(over > 0 ? p.r * Math.sqrt(Math.max(0, 1 - (over / p.cap) ** 2)) : p.r, p.r * 0.1);
    for (let j = 0; j < EYE_M; j++) {
      const al = (Math.PI * 2 * j) / EYE_M;
      const i = (k * EYE_M + j) * 3;
      out[i] = sx * (p.x + ty * Math.cos(al) * r);
      out[i + 1] = p.y - tx * Math.cos(al) * r;
      out[i + 2] = Math.sin(al) * r * p.depth;
    }
  }
  [0, EYE_K - 1].forEach((k, n) => {
    const i = (EYE_K * EYE_M + n) * 3;
    out[i] = sx * pts[k].x;
    out[i + 1] = pts[k].y;
    out[i + 2] = 0;
  });
  return out;
}

function eyeIndex(mirror: boolean): number[] {
  const idx: number[] = [];
  const tri = (a: number, b: number, c: number) => (mirror ? idx.push(a, b, c) : idx.push(a, c, b));
  for (let k = 0; k < EYE_K - 1; k++) {
    for (let j = 0; j < EYE_M; j++) {
      const a = k * EYE_M + j;
      const b = k * EYE_M + ((j + 1) % EYE_M);
      tri(a, b, b + EYE_M);
      tri(a, b + EYE_M, a + EYE_M);
    }
  }
  const lo = EYE_K * EYE_M;
  const top = (EYE_K - 1) * EYE_M;
  for (let j = 0; j < EYE_M; j++) {
    tri(lo, (j + 1) % EYE_M, j);
    tri(lo + 1, top + j, top + ((j + 1) % EYE_M));
  }
  return idx;
}

function withNormals(position: Float32Array, index: number[]): { position: THREE.BufferAttribute; normal: THREE.BufferAttribute } {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const out = { position: g.getAttribute('position') as THREE.BufferAttribute, normal: g.getAttribute('normal') as THREE.BufferAttribute };
  g.dispose();
  return out;
}

function morphGeometry(base: Float32Array, index: number[], targets: Float32Array[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const b = withNormals(base, index);
  g.setAttribute('position', b.position);
  g.setAttribute('normal', b.normal);
  g.setIndex(index);
  const t = targets.map((p) => withNormals(p, index));
  g.morphAttributes.position = t.map((x) => x.position);
  g.morphAttributes.normal = t.map((x) => x.normal);
  return g;
}

function eyeGeometry(mirror: boolean): THREE.BufferGeometry {
  const index = eyeIndex(mirror);
  return morphGeometry(eyePositions('Bar', mirror), index, EYE_MORPHS.map((k) => eyePositions(k, mirror)));
}

// ---- soft domes: mouth and heart

function domePositions(outline: [number, number][], rings: number, height: number, twoSided: boolean): { pos: Float32Array; index: number[] } {
  const n = outline.length;
  const fr = Array.from({ length: rings }, (_, r) => Math.cos(((Math.PI / 2) * r) / rings));
  const pos: number[] = [];
  const index: number[] = [];
  let rim: number[] = [];
  for (const side of twoSided ? [1, -1] : [1]) {
    const ringsIdx: number[][] = [];
    fr.forEach((f, ri) => {
      if (side === -1 && ri === 0) {
        ringsIdx.push(rim);
        return;
      }
      const ring: number[] = [];
      for (const [x, y] of outline) {
        ring.push(pos.length / 3);
        pos.push(x * f, y * f, side * height * Math.sqrt(Math.max(0, 1 - f * f)));
      }
      ringsIdx.push(ring);
    });
    if (side === 1) rim = ringsIdx[0];
    const centre = pos.length / 3;
    pos.push(0, 0, side * height);
    const tri = (a: number, b: number, c: number) => (side === 1 ? index.push(a, b, c) : index.push(a, c, b));
    for (let ri = 0; ri < rings - 1; ri++) {
      const lo = ringsIdx[ri];
      const hi = ringsIdx[ri + 1];
      for (let s = 0; s < n; s++) {
        const t = (s + 1) % n;
        tri(lo[s], lo[t], hi[t]);
        tri(lo[s], hi[t], hi[s]);
      }
    }
    const last = ringsIdx[rings - 1];
    for (let s = 0; s < n; s++) tri(last[s], last[(s + 1) % n], centre);
  }
  return { pos: new Float32Array(pos), index };
}

function mouthOutline(laugh: boolean, n = 28): [number, number][] {
  return Array.from({ length: n }, (_, s) => {
    const al = (Math.PI * 2 * s) / n;
    const cx = Math.cos(al);
    const sy = Math.sin(al);
    if (!laugh) return [0.05 * cx, 0.038 * sy] as [number, number]; // small soft "o"
    return [0.1 * cx * (1 - 0.14 * Math.max(0, -sy)), (sy > 0 ? 0.02 : 0.088) * sy] as [number, number]; // flat on top, round below
  });
}

function heartOutline(n = 40, width = 0.13): [number, number][] {
  return Array.from({ length: n }, (_, s) => {
    const t = (Math.PI * 2 * s) / n;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [(-x * width) / 32, ((y + 2.5) * width) / 32] as [number, number];
  });
}

function dropGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let k = 14; k >= 0; k--) {
    const t = (Math.PI * k) / 14;
    pts.push(new THREE.Vector2(Math.max(0, 0.036 * 1.35 * Math.sin(t) * Math.sin(t / 2) ** 1.6), 0.055 * Math.cos(t)));
  }
  return new THREE.LatheGeometry(pts, 14);
}

const RAYS = [1.0, 0.8, 0.92, 0.76, 0.94, 0.82];

function starGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const hub = new THREE.SphereGeometry(0.044, 16, 12);
  hub.scale(1, 1, 0.82);
  parts.push(hub);
  RAYS.forEach((len, k) => {
    const ray = capsule(0.019, 0.026, SPEC.starR * len - 0.026, 12, 4);
    ray.scale(1, 1, 0.82);
    ray.rotateZ((-Math.PI * 2 * k) / RAYS.length);
    parts.push(ray);
  });
  const merged = mergeGeometries(parts) as THREE.BufferGeometry;
  parts.forEach((p) => p.dispose());
  return merged;
}

function petalGeometry(): THREE.BufferGeometry {
  const parts = RAYS.map((_, k) => {
    const ray = capsule(0.014, 0.019, SPEC.starR * 0.56 - 0.019, 10, 4);
    ray.scale(1, 1, 0.8);
    ray.rotateZ((-Math.PI * 2 * (k + 0.5)) / RAYS.length);
    return ray;
  });
  const merged = mergeGeometries(parts) as THREE.BufferGeometry;
  parts.forEach((p) => p.dispose());
  return merged;
}

// ---- baked shading: soft contact occlusion written into vertex colours

type Ellipsoid = { c: THREE.Vector3; r: THREE.Vector3; gain: number };

function sphereOcclusion(px: number, py: number, pz: number, nx: number, ny: number, nz: number, e: Ellipsoid): number {
  // work in the occluder's unit-sphere space
  const dx = (e.c.x - px) / e.r.x;
  const dy = (e.c.y - py) / e.r.y;
  const dz = (e.c.z - pz) / e.r.z;
  let mx = nx * e.r.x;
  let my = ny * e.r.y;
  let mz = nz * e.r.z;
  const ml = Math.hypot(mx, my, mz) || 1;
  mx /= ml;
  my /= ml;
  mz /= ml;
  const l = Math.hypot(dx, dy, dz);
  if (l < 1) return 1;
  const nl = (mx * dx + my * dy + mz * dz) / l;
  return Math.min(1, (Math.max(0, nl + 0.25) / 1.25 / (l * l)) * e.gain);
}

function bakeShade(g: THREE.BufferGeometry, offset: THREE.Vector3, occluders: Ellipsoid[], nearBody: boolean): void {
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + offset.x;
    const y = pos.getY(i) + offset.y;
    const z = pos.getZ(i) + offset.z;
    const nx = nor.getX(i);
    const ny = nor.getY(i);
    const nz = nor.getZ(i);
    let light = 1;
    for (const e of occluders) light *= 1 - sphereOcclusion(x, y, z, nx, ny, nz, e);
    // the ground closes in on anything facing down near the floor
    light *= 1 - Math.max(0, -ny) * Math.max(0, 1 - y / 0.42) * 0.7;
    if (nearBody) {
      const f = bodyField(x + nx * 0.07, y + ny * 0.07, z + nz * 0.07);
      light *= 1 - 0.85 * THREE.MathUtils.clamp(1 - (f - 1) / 0.45, 0, 1);
    }
    // a touch deeper toward the base, like pigment settling in a cast toy
    const settle = 0.07 * (1 - THREE.MathUtils.clamp((y - 0.1) / 0.75, 0, 1));
    const shade = Math.min(1, (1 - light) * 1.05 + settle);
    col[i * 3] = 1 - 0.46 * shade;
    col[i * 3 + 1] = 1 - 0.64 * shade;
    col[i * 3 + 2] = 1 - 0.68 * shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// ------------------------------------------------------------------ materials

/**
 * Matte, soft-touch orange. Fine print-layer lines and a little grain are added to the shading
 * normal straight from the object-space height, so there is no texture to load or to tile.
 */
function bodyMaterial(color: string, lines: number): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.62,
    metalness: 0,
    sheen: 0.35,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#FF9F78'),
    vertexColors: true,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSparkPos;\nvarying vec3 vSparkUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSparkPos = position;\nvSparkUp = normalize(mat3(modelViewMatrix) * vec3(0.0, 1.0, 0.0));');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vSparkPos;
varying vec3 vSparkUp;
float sparkHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sparkNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sparkHash(i), sparkHash(i + vec3(1,0,0)), f.x), mix(sparkHash(i + vec3(0,1,0)), sparkHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(sparkHash(i + vec3(0,0,1)), sparkHash(i + vec3(1,0,1)), f.x), mix(sparkHash(i + vec3(0,1,1)), sparkHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
float sparkGrain = sparkNoise(vSparkPos * 90.0) - 0.5;
roughnessFactor = clamp(roughnessFactor + sparkGrain * 0.12, 0.05, 1.0);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  float ly = vSparkPos.y * ${lines.toFixed(1)} + 0.35 * sparkNoise(vSparkPos * vec3(5.0, 0.0, 5.0));
  float fw = fwidth(ly);
  float slope = cos(3.14159265 * fract(ly)) * (1.0 - smoothstep(0.22, 0.6, fw));
  vec3 upT = vSparkUp - normal * dot(vSparkUp, normal);
  vec3 grainT = vec3(sparkNoise(vSparkPos * 140.0 + 7.0), sparkNoise(vSparkPos * 140.0 + 19.0), sparkNoise(vSparkPos * 140.0 + 31.0)) - 0.5;
  normal = normalize(normal - upT * slope * 0.085 + grainT * 0.05);
}`,
      );
  };
  mat.customProgramCacheKey = () => `spark-body-${lines}`;
  return mat;
}

// ------------------------------------------------------------------ assembly

export interface SparkParts {
  root: THREE.Group;
  footL: THREE.Mesh;
  footR: THREE.Mesh;
  body: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  mouth: THREE.Mesh;
  sweat: THREE.Mesh;
  stemA: THREE.Mesh;
  stemB: THREE.Mesh;
  star: THREE.Mesh;
  petals: THREE.Mesh;
  /** Sits at the star, follows the stem but does not spin. Level flair hangs off it. */
  flair: THREE.Group;
  glow: THREE.MeshBasicMaterial;
  heart: THREE.BufferGeometry;
  dispose: () => void;
}

export function buildSpark(): SparkParts {
  const S = SPEC;
  const bin: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T): T => {
    bin.push(x);
    return x;
  };

  const mBody = keep(bodyMaterial(COLORS.orange, 46));
  const mStem = keep(new THREE.MeshPhysicalMaterial({ color: COLORS.orangeDeep, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#FFB999'), vertexColors: true }));
  const mInk = keep(new THREE.MeshPhysicalMaterial({ color: COLORS.ink, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18 }));
  const mBone = keep(new THREE.MeshPhysicalMaterial({ color: COLORS.bone, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 }));
  const glow = keep(new THREE.MeshBasicMaterial({ color: COLORS.hot }));

  const mesh = (name: string, g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const o = new THREE.Mesh(keep(g), m);
    o.name = name;
    o.castShadow = shadow;
    o.receiveShadow = shadow;
    return o;
  };

  const root = new THREE.Group();
  root.name = 'Mochi';

  const occluders: Ellipsoid[] = [
    { c: new THREE.Vector3(-(S.armX + S.armReach), S.armY - 0.03, S.armZ), r: new THREE.Vector3(0.17, 0.115, 0.125), gain: 0.85 },
    { c: new THREE.Vector3(S.armX + S.armReach, S.armY - 0.03, S.armZ), r: new THREE.Vector3(0.17, 0.115, 0.125), gain: 0.85 },
    { c: new THREE.Vector3(-S.footX, S.footY, S.footZ), r: new THREE.Vector3(0.17, 0.1, 0.245), gain: 0.9 },
    { c: new THREE.Vector3(S.footX, S.footY, S.footZ), r: new THREE.Vector3(0.17, 0.1, 0.245), gain: 0.9 },
    { c: new THREE.Vector3(0, STEM_Y + 0.02, 0), r: new THREE.Vector3(0.05, 0.05, 0.05), gain: 0.8 },
  ];

  // body: pivot at the bottom centre
  const bodyG = blob(24, S.bodyA, S.bodyBt, S.bodyBb, S.bodyC, S.bodyNh, S.bodyMt, S.bodyMb, S.bodyTaper);
  bodyG.translate(0, S.bodyYc - S.bodyY0, 0);
  bakeShade(bodyG, new THREE.Vector3(0, S.bodyY0, 0), occluders, false);
  {
    const base = bodyG.getAttribute('position');
    const swollen = new Float32Array(base.count * 3);
    for (let i = 0; i < base.count; i++) {
      const s = 1 + bulgeAt(base.getY(i) + S.bodyY0);
      swollen.set([base.getX(i) * s, base.getY(i), base.getZ(i) * s], i * 3);
    }
    const t = withNormals(swollen, Array.from(bodyG.getIndex()!.array));
    bodyG.morphAttributes.position = [t.position];
    bodyG.morphAttributes.normal = [t.normal];
  }
  const body = mesh('Body', bodyG, mBody);
  body.position.set(0, S.bodyY0, 0);
  root.add(body);

  const foot = (name: string, sx: number) => {
    const g = blob(10, 0.16, 0.085, 0.085, 0.235, 2.5, 2.2, 4.0);
    g.translate(0, S.footY - S.ankleY, S.footZ - 0.02);
    bakeShade(g, new THREE.Vector3(sx * S.footX, S.ankleY, 0.02), [], true);
    const o = mesh(name, g, mBody);
    o.position.set(sx * S.footX, S.ankleY, 0.02);
    root.add(o);
    return o;
  };
  const footL = foot('FootL', -1);
  const footR = foot('FootR', 1);

  const arm = (name: string, sx: number) => {
    const g = blob(10, 0.15, 0.095, 0.095, 0.105, 2.3, 2.3, 2.3);
    g.translate(sx * S.armReach, 0, 0);
    bakeShade(g, new THREE.Vector3(sx * S.armX, S.armY, S.armZ), [], true);
    const o = mesh(name, g, mBody);
    o.position.set(sx * S.armX, S.armY - S.bodyY0, S.armZ);
    body.add(o);
    return o;
  };
  const armL = arm('ArmL', -1);
  const armR = arm('ArmR', 1);

  const eye = (name: string, mirror: boolean) => {
    const o = mesh(name, eyeGeometry(mirror), mInk, false);
    o.morphTargetInfluences = EYE_MORPHS.map(() => 0);
    body.add(o);
    return o;
  };
  const eyeL = eye('EyeL', false);
  const eyeR = eye('EyeR', true);

  const mo = domePositions(mouthOutline(false), 5, 0.02, false);
  const ml = domePositions(mouthOutline(true), 5, 0.024, false);
  const mouth = mesh('Mouth', morphGeometry(mo.pos, mo.index, [ml.pos]), mInk, false);
  mouth.morphTargetInfluences = [0];
  mouth.visible = false;
  body.add(mouth);

  const sweat = mesh('Sweat', dropGeometry(), mBone, false);
  sweat.visible = false;
  body.add(sweat);

  // the sprout
  const collar = new THREE.SphereGeometry(1, 14, 10);
  collar.scale(0.05, 0.02, 0.05);
  collar.translate(0, 0.004, 0);
  const shaft = capsule(0.025, 0.021, S.stemA);
  const stemAG = mergeGeometries([collar, shaft]) as THREE.BufferGeometry;
  collar.dispose();
  shaft.dispose();
  bakeShade(stemAG, new THREE.Vector3(0, STEM_Y, 0), [], false);
  const stemA = mesh('StemA', stemAG, mStem);
  stemA.position.set(0, STEM_Y - S.bodyY0, 0);
  body.add(stemA);
  const stemBG = capsule(0.021, 0.018, S.stemB);
  bakeShade(stemBG, new THREE.Vector3(0, STEM_Y + S.stemA, 0), [], false);
  const stemB = mesh('StemB', stemBG, mStem);
  stemB.position.set(0, S.stemA, 0);
  stemA.add(stemB);
  const flair = new THREE.Group();
  flair.position.set(0, S.stemB + 0.03, 0);
  stemB.add(flair);
  const star = mesh('Star', starGeometry(), glow, false);
  flair.add(star);
  const petals = mesh('StarPetals', petalGeometry(), glow, false);
  petals.visible = false;
  star.add(petals);

  const h = domePositions(heartOutline(), 5, 0.03, true);
  const heartG = new THREE.BufferGeometry();
  const hn = withNormals(h.pos, h.index);
  heartG.setAttribute('position', hn.position);
  heartG.setAttribute('normal', hn.normal);
  heartG.setIndex(h.index);
  keep(heartG);

  return {
    root, footL, footR, body, armL, armR, eyeL, eyeR, mouth, sweat, stemA, stemB, star, petals, flair, glow,
    heart: heartG,
    dispose: () => bin.forEach((x) => x.dispose()),
  };
}
