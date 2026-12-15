'use client';

/**
 * Mochi, the tutor's companion: a small orange desk-toy that reacts to how the session is going
 * and to being touched. Stroke its head to pet it, click its body to poke it, drag its body to
 * wobble it, flick the sprout.
 *
 * The component fills its parent and renders on a transparent canvas.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type JSX } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { SparkBrain, type TeacherMood, type Zone } from './sparkBrain';
import { SparkExtras, SparkFloor } from './sparkExtras';
import { SPEC, buildSpark } from './sparkParts';
import { markFirstFrame } from '@/lib/firstFrame';
import MochiGlow from './MochiGlow';

/** tells the wrapper once this canvas has drawn, so the loading glow can hand over to Mochi */
function FirstFrame({ onDrawn }: { onDrawn: () => void }): null {
  const done = useRef(false);
  useFrame(() => { if (!done.current) { done.current = true; requestAnimationFrame(onDrawn); } });
  return null;
}

export type { TeacherMood } from './sparkBrain';

export interface TeacherSceneProps {
  mood: TeacherMood;
  className?: string;
  /** Fires once per petting session, after about a second of stroking. */
  onPet?: () => void;
  /** 1 to 10. Higher levels add a little flair to the sprout. */
  level?: number;
}

const LOOK_AT = new THREE.Vector3(0.02, 0.86, 0);
const FACE_PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), -SPEC.bodyC);
const FOV = 27;

// fiber 9 still builds a THREE.Clock for state.clock, and three 0.187 logs a deprecation notice for
// it on every Canvas. Nothing here uses that clock and the notice cannot be acted on from app code,
// so drop that one line and pass everything else three says straight through.
const earlier = THREE.getConsoleFunction() as ((type: 'log' | 'warn' | 'error', message: string, ...rest: unknown[]) => void) | null;
THREE.setConsoleFunction((type: 'log' | 'warn' | 'error', message: string, ...rest: unknown[]) => {
  if (type === 'warn' && message.startsWith('THREE.Clock:')) return;
  if (earlier) earlier(type, message, ...rest);
  else console[type](message, ...rest);
});

/** Frames Mochi for any panel shape: the whole toy, its jump and its hearts stay in view. */
function CameraRig(): null {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const dist = 5.5 * Math.max(1, 0.9 / aspect);
    camera.fov = FOV;
    camera.position.set(0.02, LOOK_AT.y + dist * 0.17, dist);
    camera.lookAt(LOOK_AT);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function Mochi({ mood, onPet, level }: { mood: TeacherMood; onPet?: () => void; level: number }): JSX.Element {
  const parts = useMemo(() => buildSpark(), []);
  const brain = useMemo(() => new SparkBrain(parts), [parts]);
  const extras = useMemo(() => new SparkExtras(parts), [parts]);
  const floor = useMemo(() => new SparkFloor(), []);
  const gl = useThree((s) => s.gl);
  const inside = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const cursor = useRef('');
  const hit = useMemo(() => new THREE.Vector3(), []);
  const local = useMemo(() => new THREE.Vector3(), []);
  const first = useRef(true);
  const zone = useRef<Zone | null>(null);

  useEffect(() => {
    brain.emit = extras.emit;
    return () => {
      extras.dispose();
      floor.dispose();
      parts.dispose();
    };
  }, [brain, extras, floor, parts]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      brain.prime(mood);
    } else brain.setMood(mood);
  }, [brain, mood]);
  useEffect(() => {
    brain.onPet = onPet;
  }, [brain, onPet]);
  useEffect(() => brain.setLevel(level), [brain, level]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => brain.setReducedMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [brain]);

  // pointer bookkeeping that has to survive the pointer leaving Mochi mid-gesture
  useEffect(() => {
    const el = gl.domElement;
    // runs before fiber's own handler: assume the pointer is over nothing until a hit says otherwise
    const move = () => {
      inside.current = true;
      zone.current = null;
    };
    const leave = () => {
      inside.current = false;
      last.current = null;
      zone.current = null;
    };
    const up = () => brain.release();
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
    parts.body.worldToLocal(local.copy(e.point));
    return local.y + SPEC.bodyY0 > SPEC.headY ? 'head' : 'body';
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
        // pixels to world units at Mochi's distance
        const cam = e.camera as THREE.PerspectiveCamera;
        const k = (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(LOOK_AT)) / gl.domElement.clientHeight;
        brain.stroke(dx * k, -dy * k, Math.hypot(dx, dy));
      }
      last.current = { x: clientX, y: clientY };
    },
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      (e.target as Element).setPointerCapture(e.pointerId);
      last.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
      brain.press(zoneOf(e));
    },
    onPointerUp: (e: ThreeEvent<PointerEvent>) => {
      (e.target as Element).releasePointerCapture(e.pointerId);
      brain.release();
    },
  };

  useFrame((state, delta) => {
    markFirstFrame();
    state.raycaster.setFromCamera(state.pointer, state.camera);
    const p = state.raycaster.ray.intersectPlane(FACE_PLANE, hit);
    if (p) brain.pointerAt(p.x, p.y, inside.current);
    brain.hover(zone.current);
    brain.update(delta);
    extras.update(Math.min(delta, 0.05), level, brain.glowOut);
    floor.update(parts, brain.glowOut);
    if (brain.cursor !== cursor.current) {
      cursor.current = brain.cursor;
      gl.domElement.style.cursor = brain.cursor;
    }
  });

  return (
    <>
      <primitive object={parts.root} {...handlers} />
      <primitive object={extras.group} />
      <primitive object={floor.mesh} />
    </>
  );
}

function Stage(props: { mood: TeacherMood; onPet?: () => void; level: number }): JSX.Element {
  return (
    <>
      <CameraRig />
      <hemisphereLight args={['#6e5a4e', '#3a1508', 0.36]} />
      <directionalLight
        position={[-2.4, 3.8, 3.2]}
        intensity={2.15}
        color="#fff0e0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-radius={7}
        shadow-blurSamples={16}
        shadow-camera-left={-1.9}
        shadow-camera-right={1.9}
        shadow-camera-top={2.4}
        shadow-camera-bottom={-1.4}
        shadow-camera-near={1}
        shadow-camera-far={10}
      />
      {/* rims: they draw the silhouette out of the dark page */}
      <directionalLight position={[2.8, 2.4, -3.2]} intensity={2.2} color="#ffd2b0" />
      <directionalLight position={[-3, 1.4, -2.6]} intensity={1.5} color="#ffd9c2" />
      <Environment resolution={64} frames={1} environmentIntensity={0.42}>
        <color attach="background" args={['#0a0807']} />
        <Lightformer form="rect" intensity={3.2} color="#fff3e6" position={[-3, 4, 3]} scale={[5, 3, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={1.1} color="#ffd8bf" position={[4, 1.5, 2]} scale={[2, 4, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="circle" intensity={2.2} color="#ffe9d6" position={[1.5, 3.5, -4]} scale={3} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={0.5} color="#d97757" position={[0, -2, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
      </Environment>
      <Mochi {...props} />
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.2} intensity={0.9} radius={0.72} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
}

export default function TeacherScene({ mood, className, onPet, level = 1 }: TeacherSceneProps): JSX.Element {
  const [drawn, setDrawn] = useState(false);
  return (
    <div className={className} style={{ position: 'relative', width: '100%', height: '100%', touchAction: 'none' }}>
      {mood === 'sleep' && (
        <div aria-hidden className="spark-zzz">
          <span style={{ animationDelay: '0s' }}>z</span><span style={{ animationDelay: '1.2s' }}>z</span><span style={{ animationDelay: '2.4s' }}>Z</span>
        </div>
      )}
      <Canvas
        dpr={[1, 2]}
        shadows="variance"
        gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: FOV, near: 0.1, far: 40, position: [0.02, 1.7, 5.5] }}
        style={{ background: 'transparent', opacity: drawn ? 1 : 0, transition: 'opacity 0.45s ease-out' }}
        aria-label="Mochi, your tutor's companion"
        role="img"
      >
        <Stage mood={mood} onPet={onPet} level={level} />
        <FirstFrame onDrawn={() => setDrawn(true)} />
      </Canvas>
      <MochiGlow gone={drawn} />
    </div>
  );
}
