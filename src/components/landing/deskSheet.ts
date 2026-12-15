/**
 * The page on the desk: the problem, the code and the tests, set in light on the surface Mochi
 * stands on. Everything is drawn once into a few textures; typing, selecting and marking are
 * uniforms, so scrolling never uploads a pixel.
 *
 * The only light the type knows is Mochi's sprout: letters near it are bright, the rest fall away.
 */
import * as THREE from 'three';
import { COLS, CW, DOTS, GUT, LH, PLANES, PROB_H, PROB_LINES, SHEET_W, X0, Z_PROB, Z_TESTS, dotX, rowZ, type Frame } from './film';

const INK = { text: '#efe7df', dim: '#8d857d', faint: '#5f5852', key: '#d9bd92', code: '#f1c3ab', mochi: '#ff9a68' };
const GOOD = new THREE.Color('#8fd08a');
const BAD = new THREE.Color('#f2574a');
const WAIT = new THREE.Color('#e9b56f');

const VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vW;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vW;
  uniform sampler2D uMap;
  uniform vec4 uRect;      // where this plane's picture sits in the texture
  uniform float uShow;     // typed up to here, 0..1 across the plane
  uniform float uGutter;   // the line number shows as soon as anything is typed
  uniform float uAlpha;
  uniform float uSel;
  uniform vec2 uSelRange;
  uniform vec3 uLight;     // the sprout: x, z and how bright
  uniform float uAmbient;
  void main() {
    vec4 t = texture2D(uMap, uRect.xy + vUv * uRect.zw);
    float cut = vUv.x < uGutter ? step(0.0001, uShow) : step(vUv.x, uShow);
    float sel = uSel * step(uSelRange.x, vUv.x) * step(vUv.x, uSelRange.y) * 0.26;
    float a = t.a + sel * (1.0 - t.a);
    vec3 rgb = (t.rgb * t.a + vec3(0.95, 0.42, 0.22) * sel * (1.0 - t.a)) / max(a, 0.0001);
    // the sprout's light runs along the line it is on and falls off quickly across the lines
    vec2 dl = vW.xz - uLight.xy;
    float near = 1.0 / (1.0 + dl.x * dl.x / 22.0 + dl.y * dl.y / 0.42);
    float lit = uAmbient + uLight.z * 1.3 * near;
    gl_FragColor = vec4(rgb * mix(vec3(1.0), vec3(1.0, 0.93, 0.85), near) * lit, a * cut * uAlpha);
  }`;

interface Lit {
  mesh: THREE.Mesh;
  u: Record<string, THREE.IUniform>;
}

export interface Sheet {
  group: THREE.Group;
  /** `lx`, `lz`: the sprout over the page, in the group's own space. */
  update(f: Frame, lx: number, lz: number, glow: number, time: number, dt: number): void;
  dispose(): void;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  const ctx = c.getContext('2d')!;
  ctx.textBaseline = 'alphabetic';
  return [c, ctx];
}

function texture(c: HTMLCanvasElement, bin: { dispose: () => void }[]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  bin.push(t);
  return t;
}

const WORD = /(\b(?:def|for|in|if|return)\b|\b(?:range|len|Counter)\b|\b\d+\b)/g;
function tint(line: string): string[] {
  const out = Array.from({ length: line.length }, () => INK.text);
  const hash = line.indexOf('#');
  const code = hash >= 0 ? line.slice(0, hash) : line;
  for (const m of code.matchAll(WORD)) for (let i = 0; i < m[0].length; i++) out[m.index + i] = /\d/.test(m[0]) ? INK.code : INK.key;
  if (hash >= 0) for (let i = hash; i < line.length; i++) out[i] = INK.mochi;
  return out;
}

export async function buildSheet(): Promise<Sheet> {
  await Promise.all(['400 64px UMono', '400 64px Ubuntu', '500 64px Ubuntu', '800 64px Cabinet'].map((f) => document.fonts.load(f).catch(() => [])));

  const bin: { dispose: () => void }[] = [];
  const group = new THREE.Group();
  const light = { value: new THREE.Vector3(0, 0, 1) };
  const ambient = { value: 0.34 };
  let amb = 0.34;
  const flat = (w: number, h: number) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateX(-Math.PI / 2);
    bin.push(g);
    return g;
  };
  const lit = (map: THREE.Texture, w: number, h: number, rect: [number, number, number, number]): Lit => {
    const u: Record<string, THREE.IUniform> = {
      uMap: { value: map },
      uRect: { value: new THREE.Vector4(...rect) },
      uShow: { value: 1 },
      uGutter: { value: 0 },
      uAlpha: { value: 1 },
      uSel: { value: 0 },
      uSelRange: { value: new THREE.Vector2(0, 1) },
      uLight: light,
      uAmbient: ambient,
    };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false });
    bin.push(m);
    const mesh = new THREE.Mesh(flat(w, h), m);
    mesh.position.y = 0.003;
    group.add(mesh);
    return { mesh, u };
  };

  // ---------------------------------------------------------------- the code, one row per plane
  const PX = 280; // pixels per unit
  const cell = CW * PX;
  const rh = LH * PX;
  const [cc, cx] = canvas(SHEET_W * PX, rh * PLANES.length);
  const fs = cell * 2; // Ubuntu Mono advances half an em
  PLANES.forEach((line, i) => {
    const base = i * rh + rh * 0.68;
    cx.font = `400 ${fs * 0.8}px UMono, ui-monospace, monospace`;
    cx.fillStyle = INK.faint;
    cx.textAlign = 'right';
    cx.fillText(String(line.row + 1), cell * (GUT - 1.2), base);
    cx.textAlign = 'center';
    cx.font = `400 ${fs}px UMono, ui-monospace, monospace`;
    const colours = tint(line.text);
    for (let k = 0; k < line.text.length; k++) {
      if (line.text[k] === ' ') continue;
      cx.fillStyle = colours[k];
      cx.fillText(line.text[k], cell * (GUT + k + 0.5), base);
    }
  });
  const codeMap = texture(cc, bin);
  const rows = PLANES.map((line, i) => {
    const p = lit(codeMap, SHEET_W, LH, [0, 1 - (i + 1) / PLANES.length, 1, 1 / PLANES.length]);
    p.mesh.position.set(0, 0.003, rowZ(line.row));
    p.u.uGutter.value = (GUT - 0.5) / COLS;
    const indent = line.text.length - line.text.trimStart().length;
    (p.u.uSelRange.value as THREE.Vector2).set((GUT + indent - 0.3) / COLS, (GUT + line.text.length + 0.3) / COLS);
    return p;
  });

  // ---------------------------------------------------------------- the problem
  const QX = 250;
  const [pc, px] = canvas(SHEET_W * QX, PROB_H * QX);
  const mono = (size: number) => `400 ${size}px UMono, ui-monospace, monospace`;
  const sans = (size: number, weight = 400) => `${weight} ${size}px Ubuntu, system-ui, sans-serif`;
  px.font = `800 ${0.5 * QX}px Cabinet, Ubuntu, sans-serif`;
  px.fillStyle = INK.text;
  px.fillText('Matching shipments', 0, 0.56 * QX);
  px.font = sans(0.19 * QX);
  px.fillStyle = INK.dim;
  px.textAlign = 'right';
  px.fillText('Lesson 2 of 10', SHEET_W * QX, 0.56 * QX);
  px.textAlign = 'left';

  type Seg = { t: string; code?: boolean; mark?: number };
  const body: Seg[][] = [
    [{ t: 'A truck takes shipments ' }, { t: 'in pairs', mark: 0 }, { t: '. A pair ' }, { t: '(i, j)', code: true }, { t: ' fits perfectly' }],
    [{ t: 'when ' }, { t: 'weights[i] + weights[j]', code: true }, { t: ' is ' }, { t: 'divisible by m', mark: 1 }, { t: '.' }],
    [{ t: 'Return ' }, { t: 'how many pairs', mark: 2 }, { t: ' fit perfectly.' }],
  ];
  const measure = (size: number, line: Seg[]) =>
    line.reduce((w, seg) => {
      px.font = seg.code ? mono(size * 0.96) : sans(size);
      return w + px.measureText(seg.t).width;
    }, 0);
  let size = 0.31 * QX;
  const widest = Math.max(...body.map((l) => measure(size, l)));
  if (widest > SHEET_W * QX - 4) size *= (SHEET_W * QX - 4) / widest;
  const markAt: { x: number; w: number; z: number }[] = [];
  body.forEach((line, li) => {
    let x = 0;
    const y = (PROB_LINES[li] - Z_PROB) * QX + size * 0.34;
    for (const seg of line) {
      px.font = seg.code ? mono(size * 0.96) : sans(size);
      px.fillStyle = seg.code ? INK.code : INK.text;
      px.fillText(seg.t, x, y);
      const w = px.measureText(seg.t).width;
      if (seg.mark !== undefined) markAt[seg.mark] = { x: x / QX, w: w / QX, z: PROB_LINES[li] };
      x += w;
    }
  });
  px.font = mono(0.25 * QX);
  px.fillStyle = INK.dim;
  px.fillText('count_shipment_pairs([2, 4, 1, 5, 3], 3)', 0, 2.98 * QX);
  const sampleW = px.measureText('count_shipment_pairs([2, 4, 1, 5, 3], 3)').width;
  px.fillStyle = INK.faint;
  px.fillText('returns', sampleW + 0.22 * QX, 2.98 * QX);
  px.fillStyle = INK.text;
  px.fillText('4', sampleW + 0.22 * QX + px.measureText('returns ').width, 2.98 * QX);
  const problem = lit(texture(pc, bin), SHEET_W, PROB_H, [0, 0, 1, 1]);
  problem.mesh.position.set(0, 0.003, Z_PROB + PROB_H / 2);

  // the phrases Mochi marks: a stroke of highlighter that grows from the left
  const markMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#d97757'), transparent: true, opacity: 0, depthWrite: false });
  bin.push(markMat);
  const marks = markAt.map((m) => {
    const g = new THREE.PlaneGeometry(1, 0.085);
    g.rotateX(-Math.PI / 2);
    g.translate(0.5, 0, 0);
    bin.push(g);
    const mat = markMat.clone();
    bin.push(mat);
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(X0 + m.x, 0.002, m.z + 0.2);
    mesh.userData.w = m.w;
    group.add(mesh);
    return mesh;
  });

  // ---------------------------------------------------------------- the caret
  const caretMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false });
  bin.push(caretMat);
  const caret = new THREE.Mesh(flat(0.034, LH * 0.74), caretMat);
  caret.visible = false;
  group.add(caret);

  // ---------------------------------------------------------------- the tests
  const ringMat = new THREE.MeshBasicMaterial({ color: '#6a625c', transparent: true, opacity: 0, depthWrite: false });
  const ringG = new THREE.RingGeometry(0.118, 0.136, 40);
  ringG.rotateX(-Math.PI / 2);
  const discG = new THREE.CircleGeometry(0.136, 40);
  discG.rotateX(-Math.PI / 2);
  bin.push(ringMat, ringG, discG);
  const dots = Array.from({ length: DOTS }, (_, i) => {
    const big = i === DOTS - 1 ? 1.75 : 1;
    const ring = new THREE.Mesh(ringG, ringMat);
    ring.position.set(dotX(i), 0.002, Z_TESTS);
    ring.scale.setScalar(big);
    const mat = new THREE.MeshBasicMaterial({ color: GOOD.clone(), transparent: true, depthWrite: false });
    bin.push(mat);
    const disc = new THREE.Mesh(discG, mat);
    disc.position.set(dotX(i), 0.004, Z_TESTS);
    disc.scale.setScalar(0.0001);
    group.add(ring, disc);
    return { ring, disc, mat, big, s: 0, state: 0 };
  });

  const TX = 250;
  const [tc, tx] = canvas(SHEET_W * TX, 1.7 * TX);
  tx.font = sans(0.17 * TX);
  tx.fillStyle = INK.dim;
  tx.textAlign = 'center';
  const at = (x: number) => (x - X0) * TX;
  tx.fillText('2 samples', at((dotX(0) + dotX(1)) / 2), 0.2 * TX);
  tx.fillText('9 hidden tests', at((dotX(2) + dotX(10)) / 2), 0.2 * TX);
  tx.fillText('100,000 shipments', at(dotX(11)), 0.2 * TX);
  tx.textAlign = 'left';
  const verdict = (y: number, count: string, colour: string, note: string) => {
    tx.font = `800 ${0.4 * TX}px Cabinet, Ubuntu, sans-serif`;
    tx.fillStyle = colour;
    tx.fillText(count, at(dotX(0) - 0.14), y * TX);
    const w = tx.measureText(count).width;
    tx.font = sans(0.21 * TX);
    tx.fillStyle = INK.text;
    tx.fillText(note, at(dotX(0) - 0.14) + w + 0.22 * TX, y * TX);
  };
  verdict(0.82, '11 of 12', '#f2574a', 'The large input ran out of time.');
  verdict(1.47, '12 of 12', '#8fd08a', 'One pass over the list. All of them, in time.');
  const testMap = texture(tc, bin);
  const labels = lit(testMap, SHEET_W, 0.36, [0, 1 - 0.36 / 1.7, 1, 0.36 / 1.7]);
  labels.mesh.position.set(0, 0.003, Z_TESTS + 0.42);
  const v1 = lit(testMap, SHEET_W, 0.62, [0, 1 - 1.0 / 1.7, 1, 0.62 / 1.7]);
  const v2 = lit(testMap, SHEET_W, 0.62, [0, 1 - 1.65 / 1.7, 1, 0.62 / 1.7]);
  v1.mesh.position.set(0, 0.003, Z_TESTS + 1.02);
  v2.mesh.position.set(0, 0.003, Z_TESTS + 1.02);
  let a1 = 0;
  let a2 = 0;

  const tmp = new THREE.Color();
  return {
    group,
    update(f, lx, lz, glow, time, dt) {
      light.value.set(lx, lz, glow);
      group.visible = f.sheet > 0.003;
      if (!group.visible) return;
      const k = 1 - Math.exp(-dt * 12);
      amb += (f.amb - amb) * (1 - Math.exp(-dt * 4));
      ambient.value = amb;

      problem.u.uAlpha.value = f.sheet * f.problem;
      marks.forEach((m, i) => {
        m.scale.x = Math.max(0.0001, (m.userData.w as number) * f.marks[i]);
        (m.material as THREE.MeshBasicMaterial).opacity = f.sheet * (f.marks[i] > 0 ? 1 : 0);
        (m.material as THREE.MeshBasicMaterial).color.set('#d97757').multiplyScalar(1.1 + 0.5 * glow);
      });

      rows.forEach((r, i) => {
        const shown = f.reveal[i];
        r.mesh.visible = shown > 0 && f.alpha[i] > 0.004;
        r.u.uShow.value = (GUT + shown) / COLS;
        r.u.uAlpha.value = f.sheet * f.alpha[i];
        r.u.uSel.value = f.select[i];
      });

      caret.visible = f.caret.on && f.sheet > 0.5;
      if (caret.visible) {
        caret.position.set(X0 + (GUT + f.caret.col + 0.12) * CW, 0.004, rowZ(f.caret.row) - 0.012);
        const mochi = f.caret.who === 'mochi';
        caretMat.color.set(mochi ? '#ff8a55' : '#fff3e4').multiplyScalar(mochi ? 2.2 : 1.5);
        caretMat.opacity = 0.55 + 0.45 * Math.round(0.5 + 0.5 * Math.sin(time * 6.5));
      }

      ringMat.opacity = f.tests * f.sheet * 0.9;
      dots.forEach((d, i) => {
        const state = f.dots[i];
        const goal = state === 0 ? 0 : state === 1 ? 0.45 + 0.1 * Math.sin(time * 9 + i) : 1;
        d.s += (goal - d.s) * k;
        if (state >= 2 && d.state < 2) d.s = Math.max(d.s, 1.28); // a small pop when the verdict lands
        d.state = state;
        d.disc.scale.setScalar(Math.max(0.0001, d.s * d.big));
        tmp.copy(state === 3 ? BAD : state === 1 ? WAIT : GOOD).multiplyScalar(state === 1 ? 0.9 : 1.25);
        d.mat.color.lerp(tmp, state === d.state ? 0.35 : 1);
        d.mat.opacity = f.sheet;
      });
      labels.u.uAlpha.value = f.tests * f.sheet;
      a1 += ((f.verdict === 1 ? 1 : 0) - a1) * k;
      a2 += ((f.verdict === 2 ? 1 : 0) - a2) * k;
      v1.mesh.visible = a1 > 0.01;
      v2.mesh.visible = a2 > 0.01;
      v1.u.uAlpha.value = a1 * f.sheet;
      v2.u.uAlpha.value = a2 * f.sheet;
      v1.u.uShow.value = a1;
      v2.u.uShow.value = a2;
    },
    dispose() {
      bin.forEach((x) => x.dispose());
    },
  };
}
