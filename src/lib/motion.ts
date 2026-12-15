'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';

/**
 * Motion preference. "system" follows prefers-reduced-motion; "off" sets
 * html[data-motion='off'], which every stylesheet honours. Stored in
 * localStorage (a non-sensitive UI preference) and applied before first paint
 * by the inline script in app/layout.tsx.
 */
export type MotionPref = 'system' | 'off';
const KEY = 'foton.motion';
const subs = new Set<() => void>();

function read(): MotionPref {
  if (typeof document === 'undefined') return 'system';
  return document.documentElement.dataset.motion === 'off' ? 'off' : 'system';
}

export const motionPref = {
  get: read,
  set(p: MotionPref) {
    const html = document.documentElement;
    if (p === 'off') html.dataset.motion = 'off';
    else delete html.dataset.motion;
    try { localStorage.setItem(KEY, p); } catch { /* private mode: keep for this page only */ }
    subs.forEach((f) => f());
  },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};

export function useMotionPref() {
  return useSyncExternalStore(motionPref.subscribe, read, () => 'system' as MotionPref);
}

/** True when decorative motion may run: OS allows it and the in-app setting is not off. */
export function useMotionOK() {
  const pref = useMotionPref();
  const [osReduce, setOsReduce] = useState(true); // assume reduced until we know (SSR-safe, no flash of motion)
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setOsReduce(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return pref !== 'off' && !osReduce;
}
