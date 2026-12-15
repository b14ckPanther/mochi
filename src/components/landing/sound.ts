/**
 * Sound for the landing page, from the app's own synthesised kit (src/lib/sfx). Browsers allow
 * no audio before a gesture, so nothing here makes a sound, or even opens an audio context,
 * until the visitor has pressed or typed something. Mute is the app's setting, shared.
 */
import { play, unlockAudio, type Sfx } from '@/lib/sfx';

let armed = false;

/** Call on the first pointerdown or keydown. */
export function armSound(): void {
  if (armed) return;
  armed = true;
  unlockAudio();
}

export function sound(name: Sfx, volume = 1, pitch = 1): void {
  if (armed) play(name, { volume, pitch });
}
