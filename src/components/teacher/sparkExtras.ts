/**
 * The small things around Mochi: hearts, confetti, sparks and puffs, plus the flair its sprout
 * earns at higher levels. All of it is instanced and pooled, so nothing is allocated per frame.
 */
import * as THREE from 'three';
import { COLORS, type SparkParts } from './sparkParts';
import type { ParticleKind } from './sparkBrain';

const POOL = 28;
const KINDS: ParticleKind[] = ['heart', 'confetti', 'spark', 'puff'];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

type Bit = { alive: boolean; p: THREE.Vector3; v: THREE.Vector3; rot: number; spin: number; tilt: number; age: number; life: number; size: number; phase: number };

const RULES: Record<ParticleKind, { gravity: number; drag: number }> = {
  heart: { gravity: 0.12, drag: 1.4 },
  confetti: { gravity: -4.4, drag: 0.9 },
  spark: { gravity: -2.6, drag: 0.6 },
  puff: { gravity: 0.25, drag: 3.2 },
};

export class SparkExtras {
  readonly group = new THREE.Group();
  private meshes = {} as Record<ParticleKind, THREE.InstancedMesh>;
  private bits = {} as Record<ParticleKind, Bit[]>;
  private bin: { dispose: () => void }[] = [];
  private dummy = new THREE.Object3D();
  private tint = new THREE.Color();
  private ember: THREE.Mesh;
  private crown: THREE.InstancedMesh;
  private time = 0;

  constructor(parts: SparkParts) {
    const palette = [COLORS.bone, '#F2A98A', COLORS.orange];
    const hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.hot).multiplyScalar(2.3) });
    const geometry: Record<ParticleKind, THREE.BufferGeometry> = {
      heart: parts.heart,
      confetti: new THREE.BoxGeometry(1, 1, 0.22),
      spark: new THREE.SphereGeometry(1, 10, 8),
      puff: new THREE.SphereGeometry(1, 12, 10),
    };
    const material: Record<ParticleKind, THREE.Material> = {
      heart: new THREE.MeshStandardMaterial({ roughness: 0.45, emissive: '#6b2c14', emissiveIntensity: 0.5 }),
      confetti: new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: '#5a2410', emissiveIntensity: 0.35 }),
      spark: hot,
      puff: new THREE.MeshStandardMaterial({ color: COLORS.bone, roughness: 1, transparent: true, opacity: 0.85 }),
    };
    for (const kind of KINDS) {
      const mesh = new THREE.InstancedMesh(geometry[kind], material[kind], POOL);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      for (let i = 0; i < POOL; i++) {
        mesh.setMatrixAt(i, this.dummy.matrix);
        mesh.setColorAt(i, this.tint.set(kind === 'heart' || kind === 'confetti' ? palette[i % palette.length] : '#ffffff'));
      }
      this.meshes[kind] = mesh;
      this.bits[kind] = Array.from({ length: POOL }, () => ({
        alive: false, p: new THREE.Vector3(), v: new THREE.Vector3(), rot: 0, spin: 0, tilt: 0, age: 0, life: 1, size: 1, phase: 0,
      }));
      this.group.add(mesh);
      if (kind !== 'heart') this.bin.push(geometry[kind]);
      this.bin.push(material[kind], mesh);
    }

    // level flair, parented to the sprout so it rides along
    this.ember = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), hot);
    this.ember.visible = false;
    parts.flair.add(this.ember);
    this.crown = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0105, 8, 6), hot, 7);
    this.crown.visible = false;
    this.crown.frustumCulled = false;
    parts.flair.add(this.crown);
    this.bin.push(this.ember.geometry, this.crown.geometry, this.crown);
  }

  emit = (kind: ParticleKind, origin: THREE.Vector3, count: number, dir = 0): void => {
    const pool = this.bits[kind];
    for (let n = 0; n < count; n++) {
      const b = pool.find((x) => !x.alive);
      if (!b) return;
      b.alive = true;
      b.age = 0;
      b.phase = rand(0, 6.28);
      b.p.copy(origin);
      b.rot = rand(-0.4, 0.4);
      b.tilt = 0;
      b.spin = 0;
      if (kind === 'heart') {
        b.p.x += rand(-0.12, 0.12);
        b.v.set(rand(-0.14, 0.14), rand(0.42, 0.62), rand(0.02, 0.12));
        b.life = rand(1.1, 1.5);
        b.size = rand(0.75, 1.05);
      } else if (kind === 'confetti') {
        b.p.x += rand(-0.25, 0.25);
        b.v.set(rand(-1.1, 1.1), rand(1.5, 2.7), rand(-0.3, 0.6));
        b.life = rand(1.2, 1.7);
        b.size = rand(0.032, 0.05);
        b.spin = rand(-9, 9);
        b.rot = rand(0, 6.28);
      } else if (kind === 'spark') {
        const side = dir || (n % 2 ? 1 : -1);
        b.v.set(side * rand(0.3, 0.75), rand(0.7, 1.25), rand(0.25, 0.7));
        b.life = rand(0.6, 0.95);
        b.size = rand(0.016, 0.026) * (count === 1 ? 1.5 : 1);
      } else {
        const side = n % 2 ? 1 : -1;
        b.p.x += side * 0.5;
        b.v.set(side * rand(0.9, 1.2), rand(0.1, 0.3), rand(0.1, 0.3));
        b.life = rand(0.55, 0.75);
        b.size = rand(0.05, 0.065);
      }
    }
  };

  update(dt: number, level: number, glow: number): void {
    this.time += dt;
    const d = this.dummy;
    for (const kind of KINDS) {
      const mesh = this.meshes[kind];
      const rule = RULES[kind];
      let dirty = false;
      this.bits[kind].forEach((b, i) => {
        if (!b.alive) return;
        dirty = true;
        b.age += dt;
        const u = b.age / b.life;
        if (u >= 1) {
          b.alive = false;
          d.scale.setScalar(0);
          d.updateMatrix();
          mesh.setMatrixAt(i, d.matrix);
          return;
        }
        b.v.y += rule.gravity * dt;
        b.v.multiplyScalar(Math.exp(-rule.drag * dt));
        b.p.addScaledVector(b.v, dt);
        if (b.p.y < 0.02 && kind !== 'heart') {
          b.p.y = 0.02;
          b.v.y *= -0.35;
          b.spin *= 0.5;
        }
        b.rot += b.spin * dt;
        b.tilt += b.spin * 0.7 * dt;
        // pop in with a little overshoot, shrink away at the end
        const k = Math.min(1, b.age / 0.2);
        const pop = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
        const fade = u > 0.62 ? 1 - ((u - 0.62) / 0.38) ** 2 : 1;
        let s = b.size * pop * fade;
        d.position.copy(b.p);
        if (kind === 'heart') d.position.x += 0.035 * Math.sin(b.phase + b.age * 4);
        if (kind === 'puff') s = b.size * (0.6 + 1.6 * u) * (1 - u) * 1.6;
        d.rotation.set(b.tilt, kind === 'heart' ? 0.5 * Math.sin(b.phase + b.age * 3) : b.tilt * 0.6, kind === 'heart' ? 0.25 * Math.sin(b.phase + b.age * 4) : b.rot);
        d.scale.setScalar(Math.max(0, s));
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      });
      if (dirty) mesh.instanceMatrix.needsUpdate = true;
    }

    // level 6+: one ember in a lazy tilted orbit around the star
    this.ember.visible = level >= 6;
    if (this.ember.visible) {
      const a = this.time * (1.1 + 0.25 * Math.min(glow, 2));
      this.ember.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.07 + 0.01, Math.sin(a) * 0.19);
      this.ember.scale.setScalar((0.75 + 0.25 * Math.sin(this.time * 5.3)) * Math.min(1.2, 0.4 + glow * 0.6));
    }
    // level 10: a slow halo of seven sparks
    this.crown.visible = level >= 10;
    if (this.crown.visible) {
      for (let i = 0; i < 7; i++) {
        const a = this.time * 0.6 + (i / 7) * Math.PI * 2;
        d.position.set(Math.cos(a) * 0.2, 0.035 * Math.sin(a + 0.6) + 0.015, Math.sin(a) * 0.2);
        d.rotation.set(0, 0, 0);
        d.scale.setScalar((0.7 + 0.3 * Math.sin(this.time * 3.1 + i * 1.7)) * Math.min(1.15, 0.35 + glow * 0.65));
        d.updateMatrix();
        this.crown.setMatrixAt(i, d.matrix);
      }
      this.crown.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.bin.forEach((x) => x.dispose());
  }
}

/**
 * The patch of desk Mochi stands on, drawn in one transparent quad: a faint pool of light, the
 * orange it bounces back, and soft analytic shadows under the body and each foot that loosen as
 * Mochi leaves the ground. It fades to nothing well inside the canvas, so the page shows through.
 */
export class SparkFloor {
  readonly mesh: THREE.Mesh;
  private uniforms = {
    uBody: { value: new THREE.Vector4(0, 0, 0, 1) },
    uYaw: { value: 0 },
    uFootL: { value: new THREE.Vector3(-0.26, 0.15, 0) },
    uFootR: { value: new THREE.Vector3(0.26, 0.15, 0) },
    uGlow: { value: 1 },
  };
  private v = new THREE.Vector3();

  constructor() {
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      vertexShader: /* glsl */ `
        varying vec2 vP;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vP = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vP;
        uniform vec4 uBody;   // x, z, height off the ground, width
        uniform float uYaw;
        uniform vec3 uFootL;  // x, z, lift
        uniform vec3 uFootR;
        uniform float uGlow;
        float ell(vec2 p, vec2 c, vec2 r) {
          vec2 d = p - c;
          float cs = cos(uYaw), sn = sin(uYaw);
          d = vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
          return length(d / r);
        }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          float h = uBody.z;
          float pool = pow(1.0 - smoothstep(0.0, 1.42, length((vP - vec2(-0.05, 0.12)) / vec2(1.0, 0.9))), 1.7);
          vec3 lit = vec3(0.040, 0.031, 0.026) * pool;
          float a = pool * 0.7;
          vec2 bc = uBody.xy + vec2(0.07, -0.06) * (1.0 + h * 2.0);
          float warm = pow(1.0 - smoothstep(0.0, 1.0 + h * 0.5, length((vP - bc) / vec2(1.0, 0.82))), 2.4) / (1.0 + h * 2.5);
          lit += vec3(0.62, 0.15, 0.06) * warm * (0.05 + 0.012 * uGlow);
          float sb = (1.0 - smoothstep(0.3, 1.22 + h * 0.6, ell(vP, bc, vec2(0.68, 0.54) * uBody.w * (1.0 + h * 0.35)))) * 0.66 / (1.0 + h * 2.4);
          float sl = (1.0 - smoothstep(0.25, 1.2, ell(vP, uFootL.xy, vec2(0.21, 0.29)))) * 0.8 / (1.0 + uFootL.z * 16.0 + h * 4.0);
          float sr = (1.0 - smoothstep(0.25, 1.2, ell(vP, uFootR.xy, vec2(0.21, 0.29)))) * 0.8 / (1.0 + uFootR.z * 16.0 + h * 4.0);
          float s = 1.0 - (1.0 - sb) * (1.0 - sl) * (1.0 - sr);
          float n = hash(gl_FragCoord.xy) - 0.5;
          vec3 rgb = max(lit * (1.0 - s) + n * 0.0009 * pool, 0.0);
          float alpha = clamp(1.0 - (1.0 - a) * (1.0 - s * 0.88) + n * 0.006 * step(0.004, a + s), 0.0, 1.0);
          gl_FragColor = vec4(rgb, alpha);
        }`,
    });
    const geometry = new THREE.PlaneGeometry(4.4, 4.4);
    geometry.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.y = 0.001;
    this.mesh.renderOrder = -1;
  }

  update(parts: SparkParts, glow: number): void {
    const u = this.uniforms;
    const root = parts.root;
    u.uBody.value.set(root.position.x, root.position.z, root.position.y, parts.body.scale.x);
    u.uYaw.value = root.rotation.y;
    parts.footL.getWorldPosition(this.v);
    u.uFootL.value.set(this.v.x, this.v.z + 0.12, Math.max(0, this.v.y - 0.15));
    parts.footR.getWorldPosition(this.v);
    u.uFootR.value.set(this.v.x, this.v.z + 0.12, Math.max(0, this.v.y - 0.15));
    u.uGlow.value = glow;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
