import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack, type KeyframeTrack } from 'three';

/**
 * The motion-captured clips from the old portfolio (Mixamo, retargeted and packed into one file by
 * MyPortfolio's build-visitor-anims script), decoded for three.js. Only the reader is here.
 */
const BONES = ['Hips', 'Spine', 'Spine1', 'Chest', 'Neck', 'Head', 'ArmL', 'ForeArmL', 'HandL', 'ArmR', 'ForeArmR', 'HandR', 'ThighL', 'ShinL', 'FootL', 'ThighR', 'ShinR', 'FootR'];
const MAGIC = 0x4d4e4156;
const POS_UNIT = 1 / 4000;
const QS = 16383 / Math.SQRT1_2;
/** the body the clips were baked on: its hips' rest height and its hip joints' height */
const BAKED_HIPS_Y = 0.91288;
const BAKED_LEG = 0.87128;

function unpackQuat(src: Int16Array, o: number, out: Float32Array, p: number) {
  const a = src[o], b = src[o + 1];
  const big = (a & 1) | ((b & 1) << 1);
  const vs = [(a >> 1) / QS, (b >> 1) / QS, src[o + 2] / QS];
  const rest = Math.sqrt(Math.max(0, 1 - vs[0] ** 2 - vs[1] ** 2 - vs[2] ** 2));
  let k = 0;
  for (let i = 0; i < 4; i++) out[p + i] = i === big ? rest : vs[k++];
}

/**
 * Every clip in the file, fitted to a body with the same bones: the hips' height is scaled by its
 * leg length, and the hips are held over the spot (the chase moves the figure itself).
 */
export function decodeAnims(buf: ArrayBuffer, hipsRest: { x: number; y: number; z: number }, leg: number) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== MAGIC) throw new Error('nour-anims: not an animation file');
  const len = dv.getUint32(8, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, len))) as {
    bones: string[];
    clips: { name: string; fps: number; frames: number }[];
  };
  const n = header.bones.length;
  if (n !== BONES.length) throw new Error('nour-anims: bone list differs');
  const k = leg / BAKED_LEG;
  let at = 12 + len;
  const out: Record<string, AnimationClip> = {};
  for (const c of header.clips) {
    const count = c.frames * (3 + n * 3);
    const q = new Int16Array(buf.slice(at, at + count * 2));
    at += count * 2;
    const times = new Float32Array(c.frames);
    const hips = new Float32Array(c.frames * 3);
    const quats = BONES.map(() => new Float32Array(c.frames * 4));
    let o = 0;
    for (let f = 0; f < c.frames; f++) {
      times[f] = f / c.fps;
      const y = q[o + 1] * POS_UNIT;
      o += 3;
      hips[f * 3] = hipsRest.x;
      hips[f * 3 + 1] = (y - BAKED_HIPS_Y) * k + hipsRest.y;
      hips[f * 3 + 2] = hipsRest.z;
      for (let b = 0; b < n; b++) { unpackQuat(q, o, quats[b], f * 4); o += 3; }
    }
    const tracks: KeyframeTrack[] = [new VectorKeyframeTrack('Hips.position', times, hips)];
    BONES.forEach((b, i) => tracks.push(new QuaternionKeyframeTrack(`${b}.quaternion`, times, quats[i])));
    out[c.name] = new AnimationClip(c.name, (c.frames - 1) / c.fps, tracks);
  }
  return out;
}
