'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { emit } from '@/lib/events';
import { CARDS } from '@/lib/cards';
import { getState, useAppState } from '@/lib/store';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let deferred: InstallEvent | null = null;
const subs = new Set<() => void>();
const emitInstall = () => subs.forEach((f) => f());

/** True while the browser lets us offer an install. */
export const useCanInstall = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => !!deferred, () => false);
export async function installApp() {
  if (!deferred) return;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null; emitInstall();
  if (outcome === 'accepted') emit({ type: 'toast', text: 'Mochi is installed. Find it with your other apps.' });
}

/** Pattern cards due for review right now. */
export function dueCards(s = getState()) {
  const now = Date.now();
  return CARDS.filter((c) => s.review[c.id] && s.review[c.id].due <= now).length;
}

/** Service worker, install prompt, offline notices and the app badge. Renders nothing. */
export default function Pwa() {
  const s = useAppState();

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    const onPrompt = (e: Event) => { e.preventDefault(); deferred = e as InstallEvent; emitInstall(); };
    const onInstalled = () => { deferred = null; emitInstall(); };
    const offline = () => emit({ type: 'toast', text: "You're offline. Lessons and grading still work. Mochi can talk again once you're back online." });
    const online = () => emit({ type: 'toast', text: 'Back online. Mochi can talk again.' });
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('offline', offline); window.addEventListener('online', online);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('offline', offline); window.removeEventListener('online', online);
    };
  }, []);

  // the dock or home-screen icon shows how many pattern cards are waiting
  const due = dueCards(s);
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    if (!nav.setAppBadge) return;
    (due ? nav.setAppBadge(due) : nav.clearAppBadge?.())?.catch(() => {});
  }, [due]);

  return null;
}
