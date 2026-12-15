'use client';
import { useSyncExternalStore } from 'react';

/**
 * BYOK key lives only in this module's memory: not localStorage, cookies, URL,
 * service worker or analytics. It is cleared on reload or by the user.
 */
let key: string | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const keystore = {
  get: () => key,
  set(k: string | null) {
    key = k && k.trim() ? k.trim() : null;
    emit();
  },
  subscribe(f: () => void) {
    subs.add(f);
    return () => subs.delete(f);
  },
};

export function useByokKey() {
  return useSyncExternalStore(keystore.subscribe, keystore.get, () => null);
}

// Settings dialog open state (shared so any button can open it)
let open = false;
const osubs = new Set<() => void>();
export const settingsDialog = {
  open() { open = true; osubs.forEach((f) => f()); },
  close() { open = false; osubs.forEach((f) => f()); },
  get: () => open,
  subscribe(f: () => void) { osubs.add(f); return () => osubs.delete(f); },
};
export function useSettingsOpen() {
  return useSyncExternalStore(settingsDialog.subscribe, settingsDialog.get, () => false);
}
