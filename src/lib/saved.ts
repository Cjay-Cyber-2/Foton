'use client';
import type { Report } from '@/shared/types';

/** Opt-in local saved reports. Public evidence only; never keys. */
const KEY = 'foton.saved.v1';

export type SavedMeta = { runId: string; mint: string; name: string | null; symbol: string | null; createdAt: string; assessment: Report['assessment']; state: Report['state'] };

export function listSaved(): SavedMeta[] {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Report[];
    return all.map((r) => ({ runId: r.runId, mint: r.mint, name: r.token.name, symbol: r.token.symbol, createdAt: r.createdAt, assessment: r.assessment, state: r.state }));
  } catch {
    return [];
  }
}
export function getSaved(runId: string): Report | null {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as Report[]).find((r) => r.runId === runId) ?? null;
  } catch {
    return null;
  }
}
export function saveReport(r: Report) {
  const all = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Report[]; } catch { return []; } })();
  const next = [r, ...all.filter((x) => x.runId !== r.runId)].slice(0, 20);
  localStorage.setItem(KEY, JSON.stringify(next));
}
export function deleteSaved(runId: string) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Report[];
    localStorage.setItem(KEY, JSON.stringify(all.filter((r) => r.runId !== runId)));
  } catch {
    /* ignore */
  }
}
