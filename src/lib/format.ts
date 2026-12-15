import type { Evidence } from '@/shared/types';
import { fmtUsd, num } from '@/shared/decimal';

export function fmtValue(e: Evidence): string {
  if (e.value === null) return 'Unavailable';
  if (typeof e.value === 'boolean') return e.value ? 'Yes' : 'No';
  const n = num(e.value);
  if (e.unit === 'USD' && n !== null) return e.metric === 'market.price_usd' || e.metric === 'verify.price_usd' ? priceUsd(n) : fmtUsd(n);
  if (e.unit === '%' && n !== null) return `${n > 0 && /change|drawdown/.test(e.metric) ? '+' : ''}${e.value}%`;
  if (e.unit === '×') return `${e.value}×`;
  const shown = n !== null && /^\d+$/.test(e.value) && n >= 1000 ? n.toLocaleString('en-US') : e.value;
  return e.unit && !['tokens', ''].includes(e.unit) && n !== null ? `${shown} ${e.unit}` : shown;
}

export function priceUsd(n: number) {
  if (n >= 1000) return `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  if (n === 0) return '$0';
  return `$${n.toPrecision(4)}`;
}

export function timeAgo(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function utc(iso: string) {
  return new Date(iso).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

export function providerLabel(e: Evidence) {
  return e.provider === 'coingecko' ? 'CoinGecko' : e.provider === 'solana-rpc' ? 'Solana RPC' : 'Derived by Foton';
}
