import type { Assessment, Check, Evidence } from '@/shared/types';
import { num } from '@/shared/decimal';

/**
 * Foton methodology 1.0 — deterministic, documented checks.
 * Thresholds are deliberately simple and published in /methodology.
 * They flag observations worth attention; they are not a safety score.
 */
export const THRESHOLDS = {
  top10SharePct: 50,
  thinReserveUsd: 100_000,
  newPoolDays: 30,
  priceDriftPct: 10,
};

const RISKY_2022 = ['transferFeeConfig', 'transferHook', 'permanentDelegate', 'defaultAccountState', 'nonTransferable', 'pausableConfig', 'confidentialTransferMint'];

type Find = (metric: string) => Evidence | undefined;

export function runChecks(find: Find): Check[] {
  const checks: Check[] = [];
  const add = (c: Check) => checks.push(c);

  const ma = find('chain.mint_authority_active');
  add({
    id: 'mint-authority',
    label: 'Supply can be increased',
    outcome: !ma || ma.value === null ? 'unknown' : ma.value === true ? 'flag' : 'clear',
    detail: !ma || ma.value === null ? 'Mint account could not be read.' : ma.value ? 'A mint authority is set, so more tokens can be created.' : 'No mint authority is set.',
    evidenceIds: ma ? [ma.id] : [],
  });

  const fa = find('chain.freeze_authority_active');
  add({
    id: 'freeze-authority',
    label: 'Accounts can be frozen',
    outcome: !fa || fa.value === null ? 'unknown' : fa.value === true ? 'flag' : 'clear',
    detail: !fa || fa.value === null ? 'Mint account could not be read.' : fa.value ? 'A freeze authority is set, so holders’ token accounts can be frozen.' : 'No freeze authority is set.',
    evidenceIds: fa ? [fa.id] : [],
  });

  const t10 = find('chain.top10_share_pct') ?? find('holders.top10_pct');
  const t10v = t10 ? num(t10.value) : null;
  add({
    id: 'concentration',
    label: `Largest 10 accounts hold ≥ ${THRESHOLDS.top10SharePct}% of supply`,
    outcome: t10v === null ? 'unknown' : t10v >= THRESHOLDS.top10SharePct ? 'flag' : 'clear',
    detail: t10v === null ? 'Concentration could not be measured.' : `${t10?.label}: ${t10v}%. Large accounts can be pools, vaults or exchanges, not individuals.`,
    evidenceIds: t10 ? [t10.id] : [],
  });

  const res = find('pools.top_reserve_usd');
  const resv = res ? num(res.value) : null;
  add({
    id: 'liquidity',
    label: `Deepest pool reserve under $${THRESHOLDS.thinReserveUsd.toLocaleString('en-US')}`,
    outcome: resv === null ? 'unknown' : resv < THRESHOLDS.thinReserveUsd ? 'flag' : 'clear',
    detail: resv === null ? 'No covered pool reserve was available.' : `Top pool reserve: $${Math.round(resv).toLocaleString('en-US')} (both sides combined).`,
    evidenceIds: res ? [res.id] : [],
  });

  const age = find('pools.top_age_days');
  const agev = age ? num(age.value) : null;
  add({
    id: 'pool-age',
    label: `Deepest pool younger than ${THRESHOLDS.newPoolDays} days`,
    outcome: agev === null ? 'unknown' : agev < THRESHOLDS.newPoolDays ? 'flag' : 'clear',
    detail: agev === null ? 'Pool creation time was not available.' : `Top pool created ${agev} days ago.`,
    evidenceIds: age ? [age.id] : [],
  });

  const prog = find('chain.token_program');
  const ext = find('chain.token2022_extensions');
  if (prog?.value === 'Token-2022') {
    const list = typeof ext?.value === 'string' ? ext.value.split(',').map((s) => s.trim()) : [];
    const risky = list.filter((x) => RISKY_2022.includes(x));
    add({
      id: 'token2022',
      label: 'Token-2022 extensions that change transfers',
      outcome: !ext ? 'unknown' : risky.length ? 'flag' : 'clear',
      detail: !ext ? 'Extensions could not be read.' : risky.length ? `Present: ${risky.join(', ')}.` : 'No transfer-altering extensions found.',
      evidenceIds: [prog.id, ...(ext ? [ext.id] : [])],
    });
  }

  const p0 = find('market.price_usd');
  const p1 = find('verify.price_usd');
  const a = p0 ? num(p0.value) : null;
  const b = p1 ? num(p1.value) : null;
  if (a !== null && b !== null && a > 0) {
    const d = ((b - a) / a) * 100;
    add({
      id: 'freshness',
      label: `Price moved > ${THRESHOLDS.priceDriftPct}% during the investigation`,
      outcome: Math.abs(d) > THRESHOLDS.priceDriftPct ? 'flag' : 'clear',
      detail: `Re-checked at report time: ${d >= 0 ? '+' : ''}${d.toFixed(2)}% vs. first read.`,
      evidenceIds: [p0!.id, p1!.id],
    });
  }
  return checks;
}

const CRITICAL = ['mint-authority', 'freeze-authority', 'concentration', 'liquidity'];

export function assess(checks: Check[], hasPrice: boolean): Assessment {
  const known = checks.filter((c) => CRITICAL.includes(c.id) && c.outcome !== 'unknown').length;
  if (known < 2 || (!hasPrice && known < 3)) return 'insufficient-evidence';
  const flags = checks.filter((c) => c.outcome === 'flag' && c.id !== 'freshness').length;
  if (flags >= 3) return 'elevated-observed-risk';
  if (flags >= 1) return 'material-risks-observed';
  return 'limited-observed-risks';
}
