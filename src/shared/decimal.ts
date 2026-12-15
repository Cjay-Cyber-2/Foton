// Exact arithmetic helpers for token amounts (base units as decimal strings).

export function parseRaw(s: string | null | undefined): bigint | null {
  if (s == null || !/^\d{1,40}$/.test(s)) return null;
  return BigInt(s);
}

/**
 * share = part / whole as a percentage string with `dp` decimals, computed with
 * BigInt so large supplies never lose precision. Returns null if invalid.
 */
export function sharePercent(part: bigint, whole: bigint, dp = 2): string | null {
  if (whole <= 0n || part < 0n || part > whole) return null;
  const scale = 10n ** BigInt(dp + 2);
  const scaled = (part * scale * 100n) / (whole * 100n); // part/whole * 10^(dp+2)
  // scaled = percentage * 10^dp
  const s = scaled.toString().padStart(dp + 1, '0');
  return dp === 0 ? s : `${s.slice(0, -dp)}.${s.slice(-dp)}`;
}

/** Format base-unit amount using decimals, exact, trimmed. */
export function formatUnits(raw: bigint, decimals: number, maxFraction = 4): string {
  const neg = raw < 0n;
  const v = neg ? -raw : raw;
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  let frac = (v % base).toString().padStart(decimals, '0').slice(0, maxFraction).replace(/0+$/, '');
  const w = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}${w}${frac ? '.' + frac : ''}`;
}

/** Parse a provider numeric string safely. Null/empty/NaN -> null (unknown, not zero). */
export function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function fmtUsd(n: number | null): string {
  if (n === null) return 'unknown';
  const a = Math.abs(n);
  if (a >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  if (a >= 1) return `$${n.toFixed(2)}`;
  if (a === 0) return '$0';
  return `$${n.toPrecision(3)}`;
}
