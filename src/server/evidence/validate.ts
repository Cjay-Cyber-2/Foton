import type { Evidence, Finding, Role } from '@/shared/types';
import { cleanText, looksLikeInjection } from '../security/sanitize';

const ID_RE = /^E-[a-z0-9]{5}$/;

/** Numbers in prose, with optional K/M/B/% suffix. */
const NUM_RE = /(?<![A-Za-z0-9-])\$?(-?\d[\d,]*(?:\.\d+)?)\s*(k|m|b|bn|million|billion|thousand|%)?(?![A-Za-z0-9])/gi;
const BENIGN = new Set([1, 5, 6, 7, 10, 20, 24, 30]);

function scale(n: number, suf?: string) {
  const s = (suf ?? '').toLowerCase();
  if (s === 'k' || s === 'thousand') return n * 1e3;
  if (s === 'm' || s === 'million') return n * 1e6;
  if (s === 'b' || s === 'bn' || s === 'billion') return n * 1e9;
  return n;
}

function evidenceNumbers(ev: Evidence[]): number[] {
  const out: number[] = [];
  for (const e of ev) {
    if (typeof e.value !== 'string') continue;
    for (const m of e.value.matchAll(/-?\d[\d,]*(?:\.\d+)?/g)) {
      const n = Number(m[0].replace(/,/g, ''));
      if (Number.isFinite(n)) out.push(n);
    }
  }
  return out;
}

/** Returns prose figures that cannot be matched (±2.5%) to any cited evidence value. */
export function unmatchedFigures(text: string, cited: Evidence[]): string[] {
  const nums = evidenceNumbers(cited);
  const bad: string[] = [];
  for (const m of text.matchAll(NUM_RE)) {
    const raw = Number(m[1].replace(/,/g, ''));
    if (!Number.isFinite(raw)) continue;
    const v = scale(raw, m[2]);
    if (!m[2] && Number.isInteger(raw) && BENIGN.has(Math.abs(raw))) continue;
    // years/dates
    if (!m[2] && raw >= 2000 && raw <= 2100) continue;
    const ok = nums.some((n) => {
      if (n === 0) return Math.abs(v) < 1e-9;
      return Math.abs(v - n) / Math.abs(n) <= 0.025 || Math.abs(raw - n) / Math.abs(n) <= 0.025;
    });
    if (!ok) bad.push(m[0].trim());
  }
  return bad;
}

type RawFinding = {
  title?: unknown;
  observation?: unknown;
  interpretation?: unknown;
  evidenceIds?: unknown;
  direction?: unknown;
  limitations?: unknown;
  confidence?: unknown;
};

/**
 * Code-enforced integrity: evidence IDs must exist and be visible to the role,
 * text is sanitised, unsupported figures downgrade confidence. Findings with no
 * valid evidence are rejected.
 */
export function validateFindings(raw: unknown, role: Role, visible: Evidence[], makeId: () => string): { findings: Finding[]; rejected: number } {
  const list: RawFinding[] = Array.isArray((raw as { findings?: unknown })?.findings) ? ((raw as { findings: RawFinding[] }).findings) : [];
  const byId = new Map(visible.map((e) => [e.id, e]));
  const findings: Finding[] = [];
  let rejected = 0;
  for (const f of list.slice(0, 5)) {
    const ids = Array.isArray(f.evidenceIds) ? f.evidenceIds.filter((x): x is string => typeof x === 'string' && ID_RE.test(x.trim())).map((x) => x.trim()) : [];
    const valid = [...new Set(ids.filter((id) => byId.has(id)))];
    const dropped = ids.length - valid.length;
    if (!valid.length) {
      rejected++;
      continue;
    }
    const title = cleanText(String(f.title ?? ''), 90);
    const observation = cleanText(String(f.observation ?? ''), 600);
    const interpretation = cleanText(String(f.interpretation ?? ''), 600);
    if (!title || !observation) {
      rejected++;
      continue;
    }
    const validation: string[] = [];
    let confidence = (['supported', 'limited', 'unverified'] as const).includes(f.confidence as never)
      ? (f.confidence as Finding['confidence'])
      : 'limited';
    if (dropped) validation.push(`${dropped} citation${dropped > 1 ? 's' : ''} removed: not in this investigator's evidence`);
    const cited = valid.map((id) => byId.get(id)!);
    const bad = unmatchedFigures(`${observation} ${interpretation}`, cited);
    if (bad.length) {
      validation.push(`Figure${bad.length > 1 ? 's' : ''} not found in cited evidence: ${bad.slice(0, 3).join(', ')}`);
      confidence = 'unverified';
    }
    if (cited.every((e) => e.status === 'unavailable') && confidence === 'supported') {
      confidence = 'limited';
      validation.push('Cited evidence is unavailable; confidence lowered');
    }
    if (looksLikeInjection(observation + interpretation)) {
      rejected++;
      continue;
    }
    const direction = (['support', 'risk', 'context'] as const).includes(f.direction as never) ? (f.direction as Finding['direction']) : 'context';
    const limitations = Array.isArray(f.limitations) ? f.limitations.slice(0, 4).map((l) => cleanText(String(l), 240)).filter(Boolean) : [];
    findings.push({ id: makeId(), role, title, observation, interpretation, evidenceIds: valid, direction, limitations, confidence, validation });
  }
  return { findings, rejected };
}

export function validIds(ids: unknown, allowed: Set<string>): string[] {
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter((x) => allowed.has(x)))];
}
