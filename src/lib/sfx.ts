/**
 * Procedural sound layer. Every sound is synthesized (no samples), pre-rendered once into an
 * AudioBuffer through an OfflineAudioContext, then played through a master gain + gentle compressor.
 * Safe on the server and in browsers without WebAudio: everything becomes a no-op.
 */

export type Sfx =
  | 'click' | 'tick' | 'type' | 'pass' | 'fail' | 'slow' | 'allPass' | 'levelUp' | 'xp' | 'hint'
  | 'open' | 'close' | 'pet' | 'purr' | 'poke' | 'giggle' | 'sad' | 'nervous' | 'whoosh' | 'card' | 'snore';

const STORE_KEY = 'oa-tutor-muted';
const MASTER = 0.35;
const SR = 44100;

type Pts = [number, number][];
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/* ---------------------------------- tiny synth kit ---------------------------------- */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let noiseBuf: AudioBuffer | null = null;
function noise(): AudioBuffer {
  if (noiseBuf) return noiseBuf;
  const n = SR * 2;
  const b = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: SR });
  const d = b.getChannelData(0);
  const r = rng(11);
  let last = 0;
  for (let i = 0; i < n; i++) { const w = r() * 2 - 1; last = last * 0.35 + w * 0.65; d[i] = last; }
  noiseBuf = b;
  return b;
}

function impulse(seconds: number, ctxRate: number): AudioBuffer {
  const n = Math.round(seconds * ctxRate);
  const b = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: ctxRate });
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    const r = rng(101 + ch * 7);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      lp += ((r() * 2 - 1) - lp) * Math.max(0.06, 0.5 * (1 - t));
      d[i] = lp * Math.pow(1 - t, 3) * (i < 40 ? i / 40 : 1);
    }
  }
  return b;
}

class Kit {
  /** Send into this for a soft room tail. */
  verbIn: GainNode | null = null;
  constructor(readonly ctx: BaseAudioContext, readonly out: AudioNode) {}

  private env(t: number, a: number, d: number, peak: number, dest: AudioNode) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(1e-4, peak * 1e-3), t + a + d);
    g.gain.linearRampToValueAtTime(0, t + a + d + 0.005);
    g.connect(dest);
    return g;
  }

  private freq(p: AudioParam, f: number | Pts, t: number) {
    if (typeof f === 'number') { p.value = f; return; }
    p.setValueAtTime(f[0][1], t + f[0][0]);
    for (let i = 1; i < f.length; i++) p.exponentialRampToValueAtTime(f[i][1], t + f[i][0]);
  }

  /** Enveloped oscillator. */
  tone(o: { type?: OscillatorType; f: number | Pts; t?: number; a?: number; d: number; g?: number; dest?: AudioNode; vib?: [number, number] }) {
    const t = o.t ?? 0, a = o.a ?? 0.003;
    const osc = this.ctx.createOscillator();
    osc.type = o.type ?? 'sine';
    this.freq(osc.frequency, o.f, t);
    if (o.vib) {
      const l = this.ctx.createOscillator(), lg = this.ctx.createGain();
      l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1];
      l.connect(lg).connect(osc.detune); l.start(t); l.stop(t + a + o.d + 0.05);
    }
    osc.connect(this.env(t, a, o.d, o.g ?? 1, o.dest ?? this.out));
    osc.start(t); osc.stop(t + a + o.d + 0.05);
  }

  /** Soft bell: sine plus a faint inharmonic partial, optionally into the reverb. */
  bell(m: number, t: number, g: number, d = 0.5, wet = 0.5) {
    const f = mtof(m);
    const dest = this.ctx.createGain();
    dest.gain.value = 1;
    dest.connect(this.out);
    if (this.verbIn && wet > 0) { const s = this.ctx.createGain(); s.gain.value = wet; dest.connect(s).connect(this.verbIn); }
    this.tone({ f, t, a: 0.004, d, g, dest });
    this.tone({ f: f * 2.0, t, a: 0.003, d: d * 0.5, g: g * 0.22, dest });
    this.tone({ f: f * 3.01, t, a: 0.002, d: d * 0.22, g: g * 0.08, dest });
  }

  /** Band-passed noise burst. */
  puff(o: { f: number | Pts; q?: number; t?: number; a?: number; d: number; g?: number; type?: BiquadFilterType; dest?: AudioNode }) {
    const t = o.t ?? 0;
    const s = this.ctx.createBufferSource();
    s.buffer = noise(); s.loop = true;
    const b = this.ctx.createBiquadFilter();
    b.type = o.type ?? 'bandpass'; b.Q.value = o.q ?? 1;
    this.freq(b.frequency, o.f, t);
    s.connect(b).connect(this.env(t, o.a ?? 0.002, o.d, o.g ?? 1, o.dest ?? this.out));
    s.start(t, 0.3); s.stop(t + (o.a ?? 0.002) + o.d + 0.05);
  }

  /** Wordless toy voice: triangle+saw through two vowel-ish formants. */
  voice(o: { f: number | Pts; t?: number; a?: number; d: number; g?: number; vow?: [number, number]; vib?: [number, number] }) {
    const t = o.t ?? 0, a = o.a ?? 0.012;
    const [f1, f2] = o.vow ?? [800, 2300];
    const mix = this.ctx.createGain();
    const mk = (type: OscillatorType, gain: number) => {
      const osc = this.ctx.createOscillator(); osc.type = type;
      this.freq(osc.frequency, o.f, t);
      if (o.vib) {
        const l = this.ctx.createOscillator(), lg = this.ctx.createGain();
        l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1];
        l.connect(lg).connect(osc.detune); l.start(t); l.stop(t + a + o.d + 0.05);
      }
      const gg = this.ctx.createGain(); gg.gain.value = gain;
      osc.connect(gg).connect(mix);
      osc.start(t); osc.stop(t + a + o.d + 0.05);
    };
    mk('triangle', 0.8); mk('sawtooth', 0.22);
    const amp = this.env(t, a, o.d, o.g ?? 1, this.out);
    for (const [fc, q, gv] of [[f1, 4, 1], [f2, 6, 0.5]] as const) {
      const b = this.ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fc; b.Q.value = q;
      const gg = this.ctx.createGain(); gg.gain.value = gv;
      mix.connect(b).connect(gg).connect(amp);
    }
    // a little of the unfiltered body so it is not nasal
    const body = this.ctx.createGain(); body.gain.value = 0.25;
    mix.connect(body).connect(amp);
  }
}

/* ---------------------------------- recipes ---------------------------------- */

// Signature motif (G major): G4 B4 D5 G5. allPass uses the first three plus a bloom, levelUp the full four.
const MOTIF = [67, 71, 74, 79];

interface Recipe { dur: number; level?: number; reverb?: number; build: (k: Kit) => void }

const RECIPES: Record<Sfx, Recipe> = {
  click: { dur: 0.08, level: 0.55, build: (k) => {
    k.tone({ f: [[0, 1500], [0.03, 900]], a: 0.001, d: 0.035, g: 0.7 });
    k.puff({ f: 2600, q: 0.8, d: 0.012, g: 0.35 });
  } },
  tick: { dur: 0.05, level: 0.35, build: (k) => { k.tone({ f: 2300, a: 0.001, d: 0.014, g: 0.8 }); } },
  type: { dur: 0.03, level: 0.22, build: (k) => {
    k.puff({ f: 3800, q: 1.4, a: 0.001, d: 0.007, g: 0.9 });
    k.tone({ f: 1500, a: 0.001, d: 0.008, g: 0.35 });
  } },
  pass: { dur: 0.5, level: 0.6, reverb: 0.8, build: (k) => { k.bell(79, 0, 0.7, 0.28, 0.4); k.bell(86, 0.07, 0.55, 0.4, 0.5); } },
  fail: { dur: 0.45, level: 0.5, build: (k) => {
    const lp = k.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(k.out);
    k.tone({ type: 'triangle', f: mtof(64), a: 0.012, d: 0.16, g: 0.8, dest: lp });
    k.tone({ type: 'triangle', f: mtof(60), t: 0.11, a: 0.015, d: 0.26, g: 0.7, dest: lp });
  } },
  slow: { dur: 0.35, level: 0.7, build: (k) => {
    k.tone({ f: [[0, 120], [0.18, 52]], a: 0.004, d: 0.22, g: 1 });
    k.puff({ f: 260, q: 0.7, type: 'lowpass', d: 0.05, g: 0.5 });
  } },
  allPass: { dur: 1.7, level: 0.75, reverb: 1.4, build: (k) => {
    [0, 1, 2].forEach((i) => k.bell(MOTIF[i], i * 0.11, 0.7, 0.7, 0.6));
    // warm bloom chord under the last note
    [55, 62, 67].forEach((m) => k.tone({ type: 'triangle', f: mtof(m), t: 0.22, a: 0.05, d: 1.0, g: 0.16 }));
    k.bell(86, 0.3, 0.32, 0.9, 0.7); k.bell(91, 0.42, 0.2, 0.9, 0.8);
  } },
  levelUp: { dur: 2.0, level: 0.8, reverb: 1.5, build: (k) => {
    MOTIF.forEach((m, i) => k.bell(m + 5, i * 0.1, 0.65, 0.65, 0.6));      // same motif, up a fourth
    [60, 65, 69].forEach((m) => k.tone({ type: 'triangle', f: mtof(m), t: 0.3, a: 0.05, d: 1.2, g: 0.15 }));
    k.bell(96, 0.5, 0.28, 1.0, 0.8); k.bell(100, 0.6, 0.2, 1.0, 0.8);
    k.puff({ f: [[0, 3000], [0.5, 9000]], q: 0.8, type: 'highpass', t: 0.35, a: 0.2, d: 0.5, g: 0.04 });
  } },
  xp: { dur: 0.4, level: 0.5, reverb: 0.6, build: (k) => { [88, 91, 95].forEach((m, i) => k.bell(m, i * 0.05, 0.45, 0.18, 0.3)); } },
  hint: { dur: 0.8, level: 0.55, reverb: 1.0, build: (k) => { k.bell(81, 0, 0.55, 0.35, 0.6); k.bell(88, 0.13, 0.5, 0.5, 0.7); } },
  open: { dur: 0.25, level: 0.5, build: (k) => {
    k.puff({ f: [[0, 400], [0.12, 1600]], q: 1.2, a: 0.03, d: 0.1, g: 0.5 });
    k.tone({ f: [[0, 520], [0.1, 760]], a: 0.01, d: 0.1, g: 0.35 });
  } },
  close: { dur: 0.22, level: 0.45, build: (k) => {
    k.puff({ f: [[0, 1500], [0.1, 380]], q: 1.2, a: 0.015, d: 0.1, g: 0.45 });
    k.tone({ f: [[0, 700], [0.09, 460]], a: 0.008, d: 0.09, g: 0.3 });
  } },
  pet: { dur: 0.6, level: 0.5, reverb: 0.5, build: (k) => {
    k.voice({ f: [[0, 480], [0.15, 640], [0.4, 560]], a: 0.08, d: 0.38, g: 0.8, vow: [650, 1700], vib: [6, 14] });
  } },
  purr: { dur: 0.9, level: 0.5, build: (k) => {
    const lp = k.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 2; lp.connect(k.out);
    const am = k.ctx.createGain(); am.gain.value = 0.55; am.connect(lp);
    const lfo = k.ctx.createOscillator(), lg = k.ctx.createGain();
    lfo.frequency.value = 26; lg.gain.value = 0.45; lfo.connect(lg).connect(am.gain); lfo.start(0); lfo.stop(0.9);
    const env = k.ctx.createGain();
    env.gain.setValueAtTime(0, 0); env.gain.linearRampToValueAtTime(1, 0.15); env.gain.setValueAtTime(1, 0.6); env.gain.linearRampToValueAtTime(0, 0.88);
    env.connect(am);
    const o = k.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(78, 0); o.frequency.linearRampToValueAtTime(70, 0.9);
    o.connect(env); o.start(0); o.stop(0.9);
  } },
  snore: { dur: 2.6, level: 0.42, reverb: 0.25, build: (k) => {
    // inhale: a low rattling saw with flutter
    const lp = k.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(220, 0); lp.frequency.linearRampToValueAtTime(380, 1.2); lp.Q.value = 3; lp.connect(k.out);
    const am = k.ctx.createGain(); am.gain.value = 0.5; am.connect(lp);
    const lfo = k.ctx.createOscillator(), lg = k.ctx.createGain(); lfo.frequency.value = 23; lg.gain.value = 0.5; lfo.connect(lg).connect(am.gain); lfo.start(0); lfo.stop(1.5);
    const env = k.ctx.createGain(); env.gain.setValueAtTime(0, 0); env.gain.linearRampToValueAtTime(1, 0.9); env.gain.setValueAtTime(1, 1.15); env.gain.linearRampToValueAtTime(0, 1.45); env.connect(am);
    const o = k.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(58, 0); o.frequency.linearRampToValueAtTime(70, 1.3); o.connect(env); o.start(0); o.stop(1.5);
    // exhale: a soft falling whistle
    const w = k.ctx.createOscillator(); w.type = 'sine'; w.frequency.setValueAtTime(980, 1.6); w.frequency.exponentialRampToValueAtTime(560, 2.45);
    const wg = k.ctx.createGain(); wg.gain.setValueAtTime(0, 1.6); wg.gain.linearRampToValueAtTime(0.09, 1.7); wg.gain.linearRampToValueAtTime(0, 2.5);
    w.connect(wg).connect(k.out); w.start(1.6); w.stop(2.55);
  } },
  poke: { dur: 0.2, level: 0.55, build: (k) => {
    k.voice({ f: [[0, 700], [0.07, 1150]], a: 0.006, d: 0.1, g: 0.9, vow: [900, 2400] });
  } },
  giggle: { dur: 0.55, level: 0.5, reverb: 0.4, build: (k) => {
    [0, 1, 2, 3].forEach((i) => k.voice({ f: [[0, 820 + (i % 2) * 260], [0.045, 1050 + (i % 2) * 300 - i * 30]], t: i * 0.09, a: 0.006, d: 0.055, g: 0.75 - i * 0.08, vow: [800, 2500] }));
  } },
  sad: { dur: 0.7, level: 0.5, reverb: 0.5, build: (k) => {
    k.voice({ f: [[0, 600], [0.2, 560], [0.5, 380]], a: 0.04, d: 0.5, g: 0.8, vow: [520, 1500], vib: [5, 22] });
  } },
  nervous: { dur: 0.6, level: 0.5, build: (k) => {
    k.voice({ f: [[0, 720], [0.08, 780]], a: 0.005, d: 0.08, g: 0.7, vow: [800, 2200], vib: [14, 40] });
    k.voice({ f: [[0, 700], [0.08, 740]], t: 0.13, a: 0.005, d: 0.08, g: 0.6, vow: [800, 2200], vib: [14, 40] });
    k.voice({ f: [[0, 560], [0.2, 470]], t: 0.28, a: 0.01, d: 0.22, g: 0.65, vow: [600, 1700], vib: [11, 35] });
  } },
  whoosh: { dur: 0.35, level: 0.45, build: (k) => {
    k.puff({ f: [[0, 300], [0.13, 2400], [0.3, 500]], q: 0.9, a: 0.1, d: 0.2, g: 0.9 });
  } },
  card: { dur: 0.15, level: 0.5, build: (k) => {
    k.puff({ f: 5200, q: 0.6, type: 'highpass', a: 0.001, d: 0.025, g: 0.5 });
    k.puff({ f: 1800, q: 0.9, t: 0.012, a: 0.002, d: 0.04, g: 0.35 });
    k.tone({ f: [[0, 190], [0.05, 120]], t: 0.015, a: 0.002, d: 0.05, g: 0.5 });
  } },
};

/* ---------------------------------- engine ---------------------------------- */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let mutedLoaded = false;
const buffers = new Map<Sfx, AudioBuffer>();
const pending = new Map<Sfx, Promise<AudioBuffer | null>>();
const lastPlayed = new Map<Sfx, number>();
const MIN_GAP: Partial<Record<Sfx, number>> = { type: 22, tick: 30, click: 40, xp: 60 };

function loadMuted() {
  if (mutedLoaded) return;
  mutedLoaded = true;
  try { muted = typeof localStorage !== 'undefined' && localStorage.getItem(STORE_KEY) === '1'; } catch { muted = false; }
}

function getCtx(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain();
    master.gain.value = MASTER;
    comp.connect(master).connect(ctx.destination);
    (ctx as unknown as { _in: AudioNode })._in = comp;
    return ctx;
  } catch { ctx = null; return null; }
}

function render(name: Sfx): Promise<AudioBuffer | null> {
  const have = buffers.get(name);
  if (have) return Promise.resolve(have);
  let p = pending.get(name);
  if (p) return p;
  const r = RECIPES[name];
  p = (async () => {
    try {
      const C = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
      const oc = new C(1, Math.ceil(r.dur * SR), SR);
      const kit = new Kit(oc, oc.destination);
      if (r.reverb) {
        const inp = oc.createGain();
        const conv = oc.createConvolver(); conv.buffer = impulse(r.reverb, SR);
        const w = oc.createGain(); w.gain.value = 0.35;
        inp.connect(conv).connect(w).connect(oc.destination);
        kit.verbIn = inp;
      }
      r.build(kit);
      const raw = await oc.startRendering();
      const d = raw.getChannelData(0);
      let peak = 0;
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
      const g = peak > 1e-6 ? (r.level ?? 0.7) / peak : 1;
      const out = new AudioBuffer({ numberOfChannels: 1, length: d.length, sampleRate: SR });
      const od = out.getChannelData(0);
      const fade = Math.min(Math.floor(SR * 0.01), d.length >> 1);
      for (let i = 0; i < d.length; i++) od[i] = d[i] * g;
      for (let i = 0; i < fade; i++) od[d.length - 1 - i] *= i / fade;
      for (let i = 0; i < Math.min(24, fade); i++) od[i] *= i / 24;
      buffers.set(name, out);
      return out;
    } catch { return null; }
  })();
  pending.set(name, p);
  return p;
}

function fire(c: AudioContext, buf: AudioBuffer, name: Sfx, volume: number, pitch: number) {
  const src = c.createBufferSource();
  src.buffer = buf;
  let rate = pitch;
  // tiny random pitch variation keeps repeated sounds from feeling mechanical
  if (name === 'type') rate *= 0.9 + Math.random() * 0.22;
  else if (name === 'tick' || name === 'click' || name === 'card') rate *= 0.97 + Math.random() * 0.06;
  src.playbackRate.value = rate;
  const g = c.createGain();
  g.gain.value = volume * (name === 'type' ? 0.8 + Math.random() * 0.4 : 1);
  src.connect(g).connect((c as unknown as { _in: AudioNode })._in);
  src.start();
  src.onended = () => { try { g.disconnect(); } catch { /* already gone */ } };
}

const ALL = Object.keys(RECIPES) as Sfx[];

export function unlockAudio(): void {
  loadMuted();
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') void c.resume().catch(() => {});
  // pre-render everything once, spread over idle slices so the main thread stays smooth
  ALL.forEach((n, i) => { if (!buffers.has(n) && !pending.has(n)) setTimeout(() => { void render(n); }, 40 * i); });
}

export function setMuted(m: boolean): void {
  loadMuted();
  muted = m;
  try { localStorage.setItem(STORE_KEY, m ? '1' : '0'); } catch { /* storage unavailable */ }
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : MASTER, ctx.currentTime, 0.02);
}

export function isMuted(): boolean {
  loadMuted();
  return muted;
}

export function play(name: Sfx, opts?: { volume?: number; pitch?: number }): void {
  try {
    loadMuted();
    if (muted) return;
    const c = getCtx();
    if (!c) return;
    const now = performance.now();
    const gap = MIN_GAP[name] ?? 0;
    if (gap && now - (lastPlayed.get(name) ?? -1e9) < gap) return;
    lastPlayed.set(name, now);
    if (c.state === 'suspended') void c.resume().catch(() => {});
    if (master) master.gain.value = MASTER;
    const volume = opts?.volume ?? 1, pitch = opts?.pitch ?? 1;
    const buf = buffers.get(name);
    if (buf) { fire(c, buf, name, volume, pitch); return; }
    // not rendered yet: render now and play if it lands quickly enough to still feel connected
    const asked = performance.now();
    void render(name).then((b) => {
      if (b && !muted && performance.now() - asked < 400) fire(c, b, name, volume, pitch);
    });
  } catch { /* audio must never break the app */ }
}
