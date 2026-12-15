import type { Assessment, Check, Dispute, Evidence, Finding, Report } from '@/shared/types';
import { fmtUsd, num } from '@/shared/decimal';
import { priceUsd } from '@/lib/format';

/**
 * Plain-language rendering of a finished report. Every sentence here is a
 * fixed translation of a documented check or a recorded evidence value; no
 * new facts are introduced. Raw figures stay one tap away in the evidence drawer.
 */

export type Tone = 'good' | 'warn' | 'unknown';

export type Tile = { id: string; tone: Tone; title: string; line: string; evidenceId?: string };

export const VERDICT: Record<Assessment, { headline: string; tone: Tone | 'bad' }> = {
  'elevated-observed-risk': { headline: 'Several warning signs', tone: 'bad' },
  'material-risks-observed': { headline: 'Some warning signs', tone: 'warn' },
  'limited-observed-risks': { headline: 'No warning signs found', tone: 'good' },
  'insufficient-evidence': { headline: 'Not enough data to judge', tone: 'unknown' },
};

const compactUsd = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return `$${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)}B`;
  if (a >= 1e6) return `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return fmtUsd(n);
};

export function verdictLine(r: Report): string {
  const known = r.checks.filter((c) => c.outcome !== 'unknown');
  const flags = known.filter((c) => c.outcome === 'flag').length;
  const drift = r.checks.some((c) => c.id === 'freshness' && c.outcome === 'flag');
  switch (r.assessment) {
    case 'limited-observed-risks':
      return drift
        ? 'No safety check raised a warning, but the price moved a lot while we checked. That is not a promise that it is safe.'
        : `All ${known.length} checks we could run came back fine. That is not a promise that it is safe.`;
    case 'material-risks-observed':
    case 'elevated-observed-risk':
      return `${flags} of the ${known.length} checks we could run raised a warning. Read what to watch before deciding.`;
    default:
      return 'We could not read enough of the basics to give a fair verdict.';
  }
}

function tile(c: Check, find: (m: string) => Evidence | undefined): Tile {
  const evidenceId = c.evidenceIds[0];
  const base = { id: c.id, evidenceId };
  const unknown = (title: string): Tile => ({ ...base, tone: 'unknown', title, line: 'We couldn’t read this, so it is not counted.' });
  const flag = c.outcome === 'flag';
  if (c.outcome === 'unknown') {
    const t: Record<string, string> = {
      'mint-authority': 'Couldn’t check if more can be made',
      'freeze-authority': 'Couldn’t check if wallets can be frozen',
      concentration: 'Couldn’t see who holds it',
      liquidity: 'Couldn’t find a trading pool',
      'pool-age': 'Couldn’t tell how long it has traded',
      token2022: 'Couldn’t read its transfer rules',
    };
    return unknown(t[c.id] ?? c.label);
  }
  const tone: Tone = flag ? 'warn' : 'good';
  switch (c.id) {
    case 'mint-authority':
      return flag
        ? { ...base, tone, title: 'More tokens can still be made', line: 'Someone can create new tokens, which would shrink everyone’s share.' }
        : { ...base, tone, title: 'No new tokens can be made', line: 'The supply is locked. Nobody can create more.' };
    case 'freeze-authority':
      return flag
        ? { ...base, tone, title: 'Wallets can be frozen', line: 'Someone has the power to freeze holders’ tokens.' }
        : { ...base, tone, title: 'Wallets can’t be frozen', line: 'Nobody has the power to freeze holders’ tokens.' };
    case 'concentration': {
      const e = find('chain.top10_share_pct') ?? find('holders.top10_pct');
      const v = e ? num(e.value) : null;
      const pct = v === null ? '' : `${Math.round(v)}%`;
      return flag
        ? { ...base, tone, title: `Top 10 wallets hold ${pct}`, line: 'A few wallets own most of it and could move the price. Some may be exchanges or pools.' }
        : { ...base, tone, title: `Top 10 wallets hold ${pct}`, line: 'Ownership is spread out. Big wallets are often exchanges or pools, not people.' };
    }
    case 'liquidity': {
      const e = find('pools.top_reserve_usd');
      const v = e ? num(e.value) : null;
      const amt = v === null ? '' : compactUsd(v);
      return flag
        ? { ...base, tone, title: `Main pool holds only ${amt}`, line: 'Thin trading. A big buy or sell could move the price a lot.' }
        : { ...base, tone, title: `Main pool holds ${amt}`, line: 'Enough money in the pool to trade without wild price jumps.' };
    }
    case 'pool-age': {
      const e = find('pools.top_age_days');
      const v = e ? num(e.value) : null;
      const days = v === null ? '' : `${Math.round(v)} day${Math.round(v) === 1 ? '' : 's'}`;
      return flag
        ? { ...base, tone, title: `Trading for only ${days}`, line: 'A new market with little history to judge.' }
        : { ...base, tone, title: `Trading for ${days}`, line: 'An established market, not a brand-new launch.' };
    }
    case 'token2022':
      return flag
        ? { ...base, tone, title: 'Has special transfer rules', line: 'This token can add fees or limits when it is moved.' }
        : { ...base, tone, title: 'Transfers work normally', line: 'No hidden fees or limits on moving it.' };
    case 'freshness':
      return flag
        ? { ...base, tone, title: 'Price jumped while we checked', line: 'It moved more than 10% during the check, so figures may be stale.' }
        : { ...base, tone, title: 'Price held steady', line: 'It barely moved while we checked, so the figures are current.' };
    default:
      return { ...base, tone, title: c.label, line: c.detail };
  }
}

export function tiles(r: Report): Tile[] {
  const byMetric = new Map(r.evidence.map((e) => [e.metric, e]));
  const find = (m: string) => byMetric.get(m);
  const order: Record<Tone, number> = { warn: 0, good: 1, unknown: 2 };
  return r.checks.map((c) => tile(c, find)).sort((a, b) => order[a.tone] - order[b.tone]);
}

export type KeyNumber = { label: string; value: string; evidenceId: string };

export function keyNumbers(r: Report): KeyNumber[] {
  const byMetric = new Map(r.evidence.map((e) => [e.metric, e]));
  const out: KeyNumber[] = [];
  const add = (metric: string, label: string, f: (n: number) => string) => {
    const e = byMetric.get(metric);
    const n = e ? num(e.value) : null;
    if (e && n !== null && n > 0) out.push({ label, value: f(n), evidenceId: e.id });
  };
  add('market.price_usd', 'Price', priceUsd);
  if (byMetric.get('market.market_cap_usd') && num(byMetric.get('market.market_cap_usd')!.value)) add('market.market_cap_usd', 'Market value', compactUsd);
  else add('market.fdv_usd', 'Market value (if all tokens existed)', compactUsd);
  add('market.volume_24h_usd', 'Traded in the last day', compactUsd);
  return out;
}

export function debateLine(d: Dispute, findings: Finding[]): string {
  if (d.resolution === 'agreement') return 'Probe tested Lens’s case and agreed with it.';
  const f = findings.find((x) => x.id === d.claimId);
  const what = f ? `“${f.title}”` : 'one of Lens’s points';
  const reply = d.responseStance === 'maintain' ? 'Lens stood by it' : d.responseStance === 'concede' ? 'Lens backed down' : d.responseStance === 'qualify' ? 'Lens added a caveat' : 'Lens did not reply in time';
  const end = { supported: 'The point stands.', contested: 'So the point only partly holds.', unresolved: 'The evidence could not settle it.', agreement: '' }[d.resolution];
  return `Probe questioned ${what}. ${reply}. ${end}`;
}
