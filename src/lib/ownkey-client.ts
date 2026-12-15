'use client';
import { useSyncExternalStore } from 'react';
import { KEY_HEADER, looksLikeKey } from './ownkey';

/*
 * The learner's own Claude key, kept in this browser only. It is never synced to their account
 * and never sent anywhere except with Mochi's own calls to Claude, in a header.
 */
const SLOT = 'mochi-claude-key';
const subs = new Set<() => void>();

export function readKey(): string | null {
  if (typeof window === 'undefined') return null;
  try { const k = localStorage.getItem(SLOT); return looksLikeKey(k) ? k : null; } catch { return null; }
}
export function saveKey(k: string | null) {
  try { if (k) localStorage.setItem(SLOT, k.trim()); else localStorage.removeItem(SLOT); } catch {}
  subs.forEach((f) => f());
}
export function useOwnKey(): string | null {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, readKey, () => null);
}
/** headers for a call to Mochi's Claude routes: the key rides along only when there is one */
export function claudeHeaders(): Record<string, string> {
  const k = readKey();
  return k ? { 'content-type': 'application/json', [KEY_HEADER]: k } : { 'content-type': 'application/json' };
}
/** the last four characters, enough to recognise a key without showing it */
export const keyTail = (k: string) => '…' + k.slice(-4);
export async function checkKey(k: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const r = await fetch('/api/key', { method: 'POST', headers: { [KEY_HEADER]: k.trim() } });
    return await r.json();
  } catch { return { ok: false, error: 'UNREACHABLE' }; }
}
