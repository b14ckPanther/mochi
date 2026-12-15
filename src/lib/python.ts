'use client';
import { REFS } from './content';

export type TestRow = { i: number; sample: boolean; ok: boolean; ms: number; err: string | null; input: string; exp: string; got: string; big: boolean };
export type RunResult = { timeout: true } | { error: string } | TestRow[];
export type TraceStep = { line: number; ev: string; vars: Record<string, string>; ret: string | null; fn: string };
export type Trace = { steps: TraceStep[]; result?: string; err?: string | null };
export type Gradable = { id: string; samples: string[]; gen: string; ref?: string };

export const LIMIT_MS = 2000;
let worker: Worker | null = null;
let ready = false;
const readyListeners = new Set<(r: boolean) => void>();
function setReady(r: boolean) { ready = r; readyListeners.forEach((f) => f(r)); }
export function onReady(f: (r: boolean) => void) { readyListeners.add(f); f(ready); return () => { readyListeners.delete(f); }; }

function make() {
  worker = new Worker('/py-worker.js');
  setReady(false);
  worker.onmessage = (e) => { if (e.data.ready) setReady(true); };
  worker.postMessage({ ping: 1 });
}
export function bootPython() { if (!worker && typeof window !== 'undefined') make(); }

function call<T>(msg: unknown, ms: number, onTimeout: T): Promise<T> {
  bootPython();
  return new Promise((res) => {
    const w = worker!;
    const t = setTimeout(() => { w.terminate(); make(); res(onTimeout); }, ms);
    w.onmessage = (e) => {
      if (e.data.ready) { setReady(true); return; }
      clearTimeout(t); setReady(true);
      res((e.data.result ?? e.data.out ?? e.data.trace) as T);
    };
    w.postMessage(msg);
  });
}
export function grade(item: Gradable, code: string, only: boolean) {
  return call<RunResult>({ code, ref: item.ref || REFS[item.id], fname: item.id, samples: item.samples, gen: item.gen, seed: 42, only }, only ? 20000 : 45000, { timeout: true });
}
export function execCode(code: string) {
  return call<string>({ exec: code }, 15000, 'Stopped after 15 seconds. Is there an endless loop?');
}
export function trace(code: string, fname: string, args: string) {
  return call<Trace>({ trace: { code, fname, args } }, 20000, { err: 'It ran too long (endless loop?).', steps: [] });
}
export function score(r: RunResult) {
  if ('timeout' in r || 'error' in r) return { pass: 0, total: 1 };
  return { pass: r.filter((t) => t.ok && t.ms <= LIMIT_MS).length, total: r.length };
}
export function summary(r: RunResult | undefined | null, only?: boolean) {
  if (!r) return 'not run yet';
  if ('timeout' in r) return 'TIME LIMIT EXCEEDED on the big hidden test (probably O(n^2) or an endless loop)';
  if ('error' in r) return 'code did not run: ' + r.error;
  const { pass, total } = score(r);
  const fails = r.filter((t) => !t.ok || t.ms > LIMIT_MS);
  return `${pass}/${total} tests passed (${only ? 'samples only' : 'full submit with hidden tests'})` +
    (fails.length ? '\nFailures:\n' + fails.slice(0, 4).map((t) => `- ${t.sample ? 'sample' : 'hidden'} test ${t.i + 1}: ${t.ok ? 'correct but too slow (' + t.ms + ' ms)' : t.err ? 'raised an error: ' + t.err.split('\n').slice(-2).join(' ') : 'wrong answer'}${t.big ? ' (large input)' : ` | input ${t.input} | expected ${t.exp} | got ${t.got}`}`).join('\n') : '');
}
