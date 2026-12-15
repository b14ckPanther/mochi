export type GameEvent =
  | { type: 'xp'; amount: number; reason: string; x?: number; y?: number }
  | { type: 'levelUp'; level: number }
  | { type: 'allPass'; title: string; tests: number }
  | { type: 'streak'; count: number }
  | { type: 'achievement'; id: string; title: string; detail: string }
  | { type: 'toast'; text: string };

type Listener = (e: GameEvent) => void;
const listeners = new Set<Listener>();

export function emit(e: GameEvent): void {
  for (const f of [...listeners]) {
    try {
      f(e);
    } catch {
      /* a bad listener must never break the game loop */
    }
  }
}

export function on(f: Listener): () => void {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}
