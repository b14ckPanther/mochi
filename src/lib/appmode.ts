'use client';
import { useSyncExternalStore } from 'react';

/** When the iPhone app opens a page here it adds ?app=ios. For the rest of that visit the site hides
 *  everything about plans, keys and accounts, because an App Store app may not point people at ways to
 *  pay or sign up outside the app. The flag lives in sessionStorage, so it ends with the visit. */
const KEY = 'mochi-in-app';

export function inApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (new URLSearchParams(window.location.search).get('app') === 'ios') sessionStorage.setItem(KEY, '1');
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

const never = () => () => {};
export const useInApp = (): boolean => useSyncExternalStore(never, inApp, () => false);
