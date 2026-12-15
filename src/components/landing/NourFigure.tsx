'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import {
  AnimationAction, AnimationClip, AnimationMixer, Vector3, Group, LoopOnce, LoopRepeat, MathUtils, Mesh,
  type MeshStandardMaterial, OrthographicCamera, PMREMGenerator,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { decodeAnims } from './nourAnims';

/** Nour's own avatar from the old portfolio, and its motion-captured clips */
const MODEL = '/models/nour.glb';
const ANIMS = '/models/nour-anims.bin';
const HEIGHT = 1.74;

type Pose = 'idle' | 'run' | 'skid' | 'catch' | 'phew';
/** which clip each chase pose plays, how fast, and how far the body leans into it */
const CLIPS: Record<Pose, { clip: string; speed: number; lean: number }> = {
  run: { clip: 'run', speed: 1.1, lean: 0 },
  skid: { clip: 'stop', speed: 1.3, lean: 0 },
  catch: { clip: 'jump', speed: 1.1, lean: 0 },
  phew: { clip: 'think', speed: 1, lean: 0 },
  idle: { clip: 'idle', speed: 1, lean: 0 },
};
const ONCE = ['stop', 'jump'];

function Model({ gltf, clips, host }: { gltf: GLTF; clips: Record<string, AnimationClip>; host: HTMLElement }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const root = useRef<Group>(null);
  const mix = useRef<{ mixer: AnimationMixer; actions: Record<string, AnimationAction>; pose: Pose; lean: number } | null>(null);

  useEffect(() => {
    const gen = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = gen.fromScene(room, 0.04);
    room.dispose(); gen.dispose();
    scene.environment = env.texture;
    gltf.scene.traverse((n) => {
      const m = n as Mesh;
      if (!m.isMesh) return;
      m.frustumCulled = false;
      (m.material as MeshStandardMaterial).envMapIntensity = 0.6;
    });
    const mixer = new AnimationMixer(gltf.scene);
    const actions: Record<string, AnimationAction> = {};
    for (const c of Object.values(clips)) {
      const a = mixer.clipAction(c);
      if (ONCE.includes(c.name)) { a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(LoopRepeat, Infinity);
      actions[c.name] = a;
    }
    actions.idle?.play();
    mix.current = { mixer, actions, pose: 'idle', lean: 0 };
    return () => { mixer.stopAllAction(); env.dispose(); scene.environment = null; };
  }, [gltf, clips, gl, scene]);

  useFrame((_, dt) => {
    const m = mix.current; if (!m) return;
    const pose = (host.dataset.pose as Pose) || 'idle';
    if (pose !== m.pose) {
      const from = m.actions[CLIPS[m.pose].clip], to = m.actions[CLIPS[pose].clip];
      if (to && to !== from) { to.reset().setEffectiveWeight(1).play(); from?.crossFadeTo(to, 0.18, false); }
      m.pose = pose;
    }
    const c = CLIPS[m.pose];
    m.actions[c.clip]?.setEffectiveTimeScale(c.speed);
    m.mixer.update(dt);
    m.lean = MathUtils.damp(m.lean, c.lean, 10, dt);
    if (root.current) root.current.rotation.z = -m.lean;
  });

  // side on, facing screen right; the wrapper's scaleX turns it round
  return (
    <group ref={root} position={[0, 0, 0]}>
      <primitive object={gltf.scene} rotation={[0, Math.PI / 2, 0]} />
    </group>
  );
}

function Rig() {
  const set = useThree((s) => s.set);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const h = HEIGHT * 1.12, w = h * aspect;
    const cam = new OrthographicCamera(-w / 2, w / 2, h * 0.94, -h * 0.06, 0.1, 20);
    cam.position.set(0, 0.0, 6);
    cam.lookAt(0, 0, 0);
    set({ camera: cam });
  }, [size, set]);
  return null;
}

/**
 * Nour's own avatar, with the old portfolio's motion-captured run, standing in for the chaser. The chase loop in
 * Maker writes the pose into the wrapper's data-pose; this only reads it and plays the clip.
 */
export default function NourFigure() {
  const host = useRef<HTMLDivElement>(null);
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [clips, setClips] = useState<Record<string, AnimationClip> | null>(null);
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    let live = true;
    const model = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL);
    Promise.all([model, fetch(ANIMS).then((r) => r.arrayBuffer())])
      .then(([g, buf]) => {
        if (!live) return;
        // fit the clips to this body: its hips' rest and its hip joints' height over the floor
        g.scene.updateMatrixWorld(true);
        const hips = g.scene.getObjectByName('Hips')!, thigh = g.scene.getObjectByName('ThighL')!;
        const leg = thigh.getWorldPosition(new Vector3()).y;
        setClips(decodeAnims(buf, hips.position, leg));
        setGltf(g);
      })
      .catch(() => {});
    setEl(host.current?.closest<HTMLElement>('.lp-fig') ?? null);
    return () => { live = false; };
  }, []);
  return (
    <div ref={host} className="lp-fig-3d">
      {gltf && clips && el ? (
        <Canvas dpr={[1, 1.75]} gl={{ alpha: true, antialias: true }} frameloop="always">
          <Rig />
          <ambientLight intensity={0.35} />
          <directionalLight position={[2, 3, 4]} intensity={1.5} color="#ffe2c8" />
          <directionalLight position={[-3, 2, -2]} intensity={0.9} color="#7fa2ff" />
          <Model gltf={gltf} clips={clips} host={el} />
        </Canvas>
      ) : null}
    </div>
  );
}
