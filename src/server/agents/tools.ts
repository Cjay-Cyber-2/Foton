import 'server-only';
import type { Evidence, ProviderError, Role, ToolName, TokenIdentity } from '@/shared/types';
import { num, parseRaw, sharePercent, formatUnits } from '@/shared/decimal';
import { Ledger } from '../evidence/ledger';
import { ProviderFailure } from '../adapters/http';
import {
  type CgClient,
  type CgToken,
  type CgPools,
  type CgPool,
  type CgInfo,
  type CgOhlcv,
  cgPaths,
  tokenPageUrl,
  poolPageUrl,
  coinPageUrl,
  idToAddress,
} from '../adapters/coingecko';
import {
  makeSolanaClient,
  explorerAddressUrl,
  TOKEN_PROGRAM,
  TOKEN_2022_PROGRAM,
} from '../adapters/solana';
import { cleanText } from '../security/sanitize';

export type ToolCtx = {
  mint: string;
  ledger: Ledger;
  cg: CgClient;
  sol: ReturnType<typeof makeSolanaClient>;
  signal: AbortSignal;
};

export type ToolResult = { ok: true; evidence: Evidence[] } | { ok: false; error: ProviderError; message: string };

export const TOOL_CATALOG: Record<ToolName, { title: string; description: string; publicAction: string }> = {
  market_snapshot: {
    title: 'Market snapshot',
    description: 'CoinGecko token price, 24h volume, market cap and FDV (if reported), total tracked pool reserve.',
    publicAction: 'Reading the CoinGecko market snapshot',
  },
  pool_profile: {
    title: 'Pool profile',
    description: 'CoinGecko on-chain pools for this token: top pool by reserve, its 24h volume, trades, buyers/sellers, price change and age.',
    publicAction: 'Profiling DEX pools on CoinGecko',
  },
  market_history: {
    title: 'Market history',
    description: 'Up to 30 daily closes for the top pool from CoinGecko OHLCV, with 30d change and peak-to-latest drawdown.',
    publicAction: 'Pulling 30 days of CoinGecko price history',
  },
  mint_state: {
    title: 'Mint state',
    description: 'Solana RPC getAccountInfo on the mint: owning token program, decimals, supply, mint authority, freeze authority, Token-2022 extensions.',
    publicAction: 'Inspecting the mint account on Solana',
  },
  account_concentration: {
    title: 'Account concentration',
    description: 'Solana RPC getTokenLargestAccounts + getTokenSupply: share of total supply in the largest 1/10/20 token accounts, distinct owners; plus CoinGecko holder stats if reported.',
    publicAction: 'Measuring supply concentration on Solana',
  },
  verify_evidence: {
    title: 'Verify evidence',
    description: 'Arbiter-only fresh re-fetch of price to check freshness and drift.',
    publicAction: 'Re-checking the price at source',
  },
};

export const ROLE_TOOLS: Record<Role, ToolName[]> = {
  advocate: ['market_snapshot', 'pool_profile', 'market_history'],
  skeptic: ['mint_state', 'account_concentration', 'pool_profile', 'market_snapshot'],
};

function fail(e: unknown): ToolResult {
  if (e instanceof ProviderFailure) return { ok: false, error: e.code, message: e.message };
  return { ok: false, error: 'unknown', message: 'Unexpected error' };
}

function n2s(n: number | null, dp?: number): string | null {
  if (n === null) return null;
  if (dp === undefined) return String(n);
  return n.toFixed(dp);
}

// ---------------------------------------------------------------------------
// Shared memoised fetches so both roles can cite the same observation
// ---------------------------------------------------------------------------

type Memo = Map<string, Promise<unknown>>;
const memos = new WeakMap<Ledger, Memo>();
function memo<T>(ctx: ToolCtx, key: string, fn: () => Promise<T>): Promise<T> {
  let m = memos.get(ctx.ledger);
  if (!m) memos.set(ctx.ledger, (m = new Map()));
  if (!m.has(key)) m.set(key, fn().catch((e) => { m!.delete(key); throw e; }));
  return m.get(key) as Promise<T>;
}

// ---------------------------------------------------------------------------

async function marketSnapshot(ctx: ToolCtx, role: Role | 'arbiter'): Promise<ToolResult> {
  try {
    const recs = await memo(ctx, 'market_snapshot', async () => {
      const { data, fetchedAt, endpoint } = await ctx.cg.get<CgToken>(cgPaths.token(ctx.mint), ctx.signal);
      const a = data.data?.attributes;
      if (!a || a.address !== ctx.mint) throw new ProviderFailure('not_found', 'CoinGecko does not track this mint');
      const src = coinPageUrl(a.coingecko_coin_id, ctx.mint);
      const base = { provider: 'coingecko' as const, sourceUrl: src, endpointLabel: `${ctx.cg.label} · GET ${endpoint}`, fetchedAt, tool: 'market_snapshot' as const };
      const out: Evidence[] = [];
      out.push(ctx.ledger.add({ ...base, metric: 'market.price_usd', label: 'Price', value: n2s(num(a.price_usd)), unit: 'USD', coverage: 'CoinGecko aggregate across tracked pools' }, role));
      const vol = num(a.volume_usd?.h24);
      out.push(ctx.ledger.add({ ...base, metric: 'market.volume_24h_usd', label: 'Trading volume, 24h', value: n2s(vol, 0), unit: 'USD', window: '24h', coverage: 'Pools tracked by CoinGecko on Solana', caveats: ['DEX volume only; centralised exchanges not included'] }, role));
      const mc = num(a.market_cap_usd);
      out.push(ctx.ledger.add({ ...base, metric: 'market.market_cap_usd', label: 'Market cap', value: n2s(mc, 0), unit: 'USD', coverage: 'As reported by CoinGecko', caveats: mc === null ? ['Not reported by CoinGecko: unknown, not zero'] : [] }, role));
      const fdv = num(a.fdv_usd);
      out.push(ctx.ledger.add({ ...base, metric: 'market.fdv_usd', label: 'Fully diluted valuation', value: n2s(fdv, 0), unit: 'USD', coverage: 'Price × total supply', caveats: ['FDV is not market cap; it assumes the full supply at today’s price'] }, role));
      out.push(ctx.ledger.add({ ...base, metric: 'market.total_reserve_usd', label: 'Reserve across tracked pools', value: n2s(num(a.total_reserve_in_usd), 0), unit: 'USD', coverage: 'Sum of pool reserves tracked by CoinGecko', caveats: ['Pool reserves are not the amount that can be sold without moving price'] }, role));
      return out;
    });
    recs.forEach((r) => ctx.ledger.grant(r.id, role));
    return { ok: true, evidence: recs };
  } catch (e) {
    return fail(e);
  }
}

function pickTopPool(pools: CgPool[], mint: string) {
  const covered = pools.filter((p) => idToAddress(p.relationships?.base_token?.data?.id) === mint || idToAddress(p.relationships?.quote_token?.data?.id) === mint);
  const sorted = [...covered].sort((x, y) => (num(y.attributes?.reserve_in_usd) ?? -1) - (num(x.attributes?.reserve_in_usd) ?? -1));
  return { covered, top: sorted[0] };
}

async function poolProfile(ctx: ToolCtx, role: Role | 'arbiter'): Promise<ToolResult> {
  try {
    const recs = await memo(ctx, 'pool_profile', async () => {
      const { data, fetchedAt, endpoint } = await ctx.cg.get<CgPools>(cgPaths.pools(ctx.mint), ctx.signal);
      const pools = Array.isArray(data.data) ? data.data : [];
      const { covered, top } = pickTopPool(pools, ctx.mint);
      const baseInfo = { provider: 'coingecko' as const, endpointLabel: `${ctx.cg.label} · GET ${endpoint}`, fetchedAt, tool: 'pool_profile' as const };
      const out: Evidence[] = [];
      out.push(ctx.ledger.add({ ...baseInfo, sourceUrl: tokenPageUrl(ctx.mint), metric: 'pools.count_covered', label: 'Pools returned (first page)', value: String(covered.length), unit: 'pools', coverage: 'First page of CoinGecko’s pool list for this token', caveats: covered.length >= 20 ? ['More pools may exist beyond the first page'] : [] }, role));
      if (!top) return out;
      const pa = top.attributes ?? {};
      const poolAddr = pa.address && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(pa.address) ? pa.address : null;
      const isBase = idToAddress(top.relationships?.base_token?.data?.id) === ctx.mint;
      const dex = cleanText(top.relationships?.dex?.data?.id ?? 'unknown dex', 40);
      const name = cleanText(pa.name ?? 'pool', 60);
      const src = poolAddr ? poolPageUrl(poolAddr) : tokenPageUrl(ctx.mint);
      const b = { ...baseInfo, sourceUrl: src };
      const orient = isBase ? [] : ['This token is the quote side of the pool; price fields refer to the base token'];
      out.push(ctx.ledger.add({ ...b, metric: 'pools.top_pool', label: 'Deepest covered pool', value: `${name} on ${dex}${poolAddr ? ` (${poolAddr})` : ''}`, unit: '', coverage: 'Highest reserve among returned pools', caveats: orient }, role));
      const reserve = num(pa.reserve_in_usd);
      const rec = ctx.ledger.add({ ...b, metric: 'pools.top_reserve_usd', label: 'Top pool reserve', value: n2s(reserve, 0), unit: 'USD', coverage: 'Single pool', caveats: ['Reserve is both sides of the pool combined; not guaranteed exit capacity for a given trade size'] }, role);
      out.push(rec);
      const v24 = num(pa.volume_usd?.h24);
      const volRec = ctx.ledger.add({ ...b, metric: 'pools.top_volume_24h_usd', label: 'Top pool volume, 24h', value: n2s(v24, 0), unit: 'USD', window: '24h', coverage: 'Single pool' }, role);
      out.push(volRec);
      const pc = num(pa.price_change_percentage?.h24);
      out.push(ctx.ledger.add({ ...b, metric: 'pools.top_price_change_24h_pct', label: 'Top pool price change, 24h', value: n2s(pc, 2), unit: '%', window: '24h', coverage: 'Single pool', caveats: orient }, role));
      const tx = pa.transactions?.h24;
      if (tx) {
        out.push(ctx.ledger.add({ ...b, metric: 'pools.top_buys_sells_24h', label: 'Top pool trades, 24h (buys / sells)', value: tx.buys != null && tx.sells != null ? `${tx.buys} / ${tx.sells}` : null, unit: 'trades', window: '24h', coverage: 'Single pool' }, role));
        out.push(ctx.ledger.add({ ...b, metric: 'pools.top_unique_traders_24h', label: 'Top pool distinct buyers / sellers, 24h', value: tx.buyers != null && tx.sellers != null ? `${tx.buyers} / ${tx.sellers}` : null, unit: 'addresses', window: '24h', coverage: 'Single pool', caveats: ['Addresses are not people; one person can use many addresses'] }, role));
      }
      if (pa.pool_created_at) {
        const ageDays = (Date.now() - Date.parse(pa.pool_created_at)) / 86400000;
        if (Number.isFinite(ageDays) && ageDays >= 0)
          out.push(ctx.ledger.add({ ...b, metric: 'pools.top_age_days', label: 'Top pool age', value: ageDays.toFixed(0), unit: 'days', coverage: 'From pool creation timestamp', observedAt: pa.pool_created_at }, role));
      }
      if (reserve !== null && v24 !== null && reserve > 0) {
        out.push(ctx.ledger.add({
          provider: 'derived', tool: 'pool_profile', sourceUrl: src, endpointLabel: 'Derived by Foton', fetchedAt,
          metric: 'pools.top_turnover_ratio', label: 'Top pool 24h volume ÷ reserve', value: (v24 / reserve).toFixed(2), unit: '×', window: '24h',
          coverage: 'Single pool', derivedFrom: [volRec.id, rec.id], formula: 'volume_24h_usd / reserve_in_usd',
          caveats: ['High turnover can mean active demand or a lot of churn; it does not show exit depth'],
        }, role));
      }
      return out;
    });
    recs.forEach((r) => ctx.ledger.grant(r.id, role));
    return { ok: true, evidence: recs };
  } catch (e) {
    return fail(e);
  }
}

async function marketHistory(ctx: ToolCtx, role: Role | 'arbiter'): Promise<ToolResult> {
  try {
    const { data } = await ctx.cg.get<CgPools>(cgPaths.pools(ctx.mint), ctx.signal);
    const { top } = pickTopPool(Array.isArray(data.data) ? data.data : [], ctx.mint);
    const poolAddr = top?.attributes?.address;
    if (!poolAddr || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(poolAddr)) throw new ProviderFailure('not_found', 'No covered pool for history');
    const res = await ctx.cg.get<CgOhlcv>(cgPaths.ohlcv(poolAddr, ctx.mint), ctx.signal);
    const list = res.data.data?.attributes?.ohlcv_list ?? [];
    const rows = list
      .filter((r) => Array.isArray(r) && r.length >= 5 && Number.isFinite(r[0]) && Number.isFinite(r[4]) && r[4] > 0)
      .map((r) => [r[0], r[4]] as [number, number])
      .sort((a, b) => a[0] - b[0]);
    if (rows.length < 2) throw new ProviderFailure('not_found', 'Not enough history returned');
    const b = { provider: 'coingecko' as const, sourceUrl: poolPageUrl(poolAddr), endpointLabel: `${ctx.cg.label} · GET ${res.endpoint}`, fetchedAt: res.fetchedAt, tool: 'market_history' as const };
    const first = rows[0][1];
    const last = rows[rows.length - 1][1];
    const peak = Math.max(...rows.map((r) => r[1]));
    const days = rows.length;
    const out: Evidence[] = [];
    const series = ctx.ledger.add({ ...b, metric: 'history.daily_closes', label: 'Daily closes (top pool)', value: String(days), unit: 'days', window: `${days}d`, coverage: 'Top pool only, USD, daily candles', series: rows, observedAt: new Date(rows[rows.length - 1][0] * 1000).toISOString() }, role);
    out.push(series);
    out.push(ctx.ledger.add({ ...b, provider: 'derived', endpointLabel: 'Derived by Foton from CoinGecko OHLCV', metric: 'history.change_pct', label: `Price change over ${days} daily closes`, value: (((last - first) / first) * 100).toFixed(1), unit: '%', window: `${days}d`, coverage: 'Top pool only', derivedFrom: [series.id], formula: '(last_close - first_close) / first_close' }, role));
    out.push(ctx.ledger.add({ ...b, provider: 'derived', endpointLabel: 'Derived by Foton from CoinGecko OHLCV', metric: 'history.drawdown_from_peak_pct', label: 'Latest close vs. highest close in window', value: (((last - peak) / peak) * 100).toFixed(1), unit: '%', window: `${days}d`, coverage: 'Top pool only, daily closes (intraday highs ignored)', derivedFrom: [series.id], formula: '(last_close - max_close) / max_close' }, role));
    return { ok: true, evidence: out };
  } catch (e) {
    return fail(e);
  }
}

export type MintFacts = { program: 'spl-token' | 'token-2022' | 'other'; decimals: number | null; supplyRaw: string | null };

async function mintStateFetch(ctx: ToolCtx) {
  return memo(ctx, 'mint_raw', () => ctx.sol.getMint(ctx.mint, ctx.signal));
}

async function mintState(ctx: ToolCtx, role: Role | 'arbiter'): Promise<ToolResult> {
  try {
    const recs = await memo(ctx, 'mint_state', async () => {
      const { result, fetchedAt } = await mintStateFetch(ctx);
      const v = result.value;
      const src = explorerAddressUrl(ctx.mint);
      const b = { provider: 'solana-rpc' as const, sourceUrl: src, endpointLabel: `Solana RPC (${ctx.sol.rpcLabel}) · getAccountInfo jsonParsed`, fetchedAt, slot: result.context.slot, commitment: 'confirmed', tool: 'mint_state' as const };
      if (!v) throw new ProviderFailure('not_found', 'No account at this address');
      const prog = v.owner === TOKEN_PROGRAM ? 'SPL Token' : v.owner === TOKEN_2022_PROGRAM ? 'Token-2022' : null;
      const parsed = Array.isArray(v.data) ? undefined : v.data.parsed;
      if (!prog || parsed?.type !== 'mint' || !parsed.info) throw new ProviderFailure('not_found', 'Address is not a token mint');
      const info = parsed.info;
      const out: Evidence[] = [];
      out.push(ctx.ledger.add({ ...b, metric: 'chain.token_program', label: 'Token program', value: prog, unit: '', coverage: 'Mint account owner' }, role));
      out.push(ctx.ledger.add({ ...b, metric: 'chain.decimals', label: 'Decimals', value: String(info.decimals ?? ''), unit: '', coverage: 'Mint account' }, role));
      out.push(ctx.ledger.add({
        ...b, metric: 'chain.mint_authority_active', label: 'Mint authority set', value: info.mintAuthority ? true : false, unit: '',
        coverage: 'Mint account', caveats: info.mintAuthority ? [`Authority address ${info.mintAuthority} can mint more supply`] : ['No mint authority: supply cannot be increased by the token program'],
      }, role));
      out.push(ctx.ledger.add({
        ...b, metric: 'chain.freeze_authority_active', label: 'Freeze authority set', value: info.freezeAuthority ? true : false, unit: '',
        coverage: 'Mint account', caveats: info.freezeAuthority ? [`Authority address ${info.freezeAuthority} can freeze token accounts`] : ['No freeze authority'],
      }, role));
      if (info.supply && info.decimals != null) {
        const raw = parseRaw(info.supply);
        out.push(ctx.ledger.add({ ...b, metric: 'chain.supply', label: 'Total supply', value: raw !== null ? formatUnits(raw, info.decimals, 2) : null, unit: 'tokens', coverage: 'Mint account (total, not circulating)', caveats: ['Total mint supply; circulating supply is not known from the mint alone'] }, role));
      }
      if (prog === 'Token-2022') {
        const exts = (info.extensions ?? []).map((x) => cleanText(String(x.extension ?? 'unknown'), 40));
        out.push(ctx.ledger.add({ ...b, metric: 'chain.token2022_extensions', label: 'Token-2022 extensions', value: exts.length ? exts.join(', ') : 'none', unit: '', coverage: 'Mint account', caveats: exts.length ? ['Effects of extensions (e.g. transfer fees, hooks, permanent delegate) are not fully evaluated by Foton'] : [] }, role));
      }
      return out;
    });
    recs.forEach((r) => ctx.ledger.grant(r.id, role));
    return { ok: true, evidence: recs };
  } catch (e) {
    return fail(e);
  }
}

async function accountConcentration(ctx: ToolCtx, role: Role | 'arbiter'): Promise<ToolResult> {
  const out: Evidence[] = [];
  let rpcError: ProviderFailure | null = null;
  try {
    const recs = await memo(ctx, 'concentration', async () => {
      const r: Evidence[] = [];
      const [largest, supply] = await Promise.all([ctx.sol.getLargest(ctx.mint, ctx.signal), ctx.sol.getSupply(ctx.mint, ctx.signal)]);
      const total = parseRaw(supply.result.value.amount);
      const accts = largest.result.value.filter((a) => a.decimals === supply.result.value.decimals);
      if (total === null || total <= 0n) throw new ProviderFailure('invalid_response', 'Supply is zero or unreadable');
      const sum = (k: number) => accts.slice(0, k).reduce((acc, a) => acc + (parseRaw(a.amount) ?? 0n), 0n);
      const slotNote = largest.result.context.slot !== supply.result.context.slot
        ? [`Supply read at slot ${supply.result.context.slot}, accounts at slot ${largest.result.context.slot}`]
        : [];
      const base = {
        provider: 'derived' as const, sourceUrl: explorerAddressUrl(ctx.mint), fetchedAt: largest.fetchedAt,
        endpointLabel: `Solana RPC (${ctx.sol.rpcLabel}) · getTokenLargestAccounts + getTokenSupply`,
        slot: largest.result.context.slot, commitment: 'confirmed', tool: 'account_concentration' as const,
        formula: 'sum(raw balances of largest N token accounts) / total raw supply',
      };
      const common = ['Token accounts are not people: pool vaults, exchanges and programs hold large accounts', ...slotNote];
      for (const k of [1, 10, 20]) {
        if (accts.length < Math.min(k, 1)) continue;
        const n = Math.min(k, accts.length);
        r.push(ctx.ledger.add({ ...base, metric: `chain.top${k}_share_pct`, label: `Largest ${n} token account${n > 1 ? 's' : ''}, share of total supply`, value: sharePercent(sum(n), total, 2), unit: '%', coverage: `${n} of the largest token accounts (RPC returns up to 20)`, caveats: common }, role));
      }
      // Distinct owners among the largest accounts (best effort).
      try {
        const owners = await ctx.sol.getAccounts(accts.map((a) => a.address), ctx.signal);
        const set = new Set<string>();
        for (const acc of owners.result.value) {
          const o = acc && !Array.isArray(acc.data) ? acc.data.parsed?.info?.owner : undefined;
          if (o) set.add(o);
        }
        if (set.size)
          r.push(ctx.ledger.add({ ...base, endpointLabel: `Solana RPC (${ctx.sol.rpcLabel}) · getMultipleAccounts jsonParsed`, formula: 'count(distinct owner of largest token accounts)', metric: 'chain.top_accounts_distinct_owners', label: `Distinct owner addresses behind the largest ${accts.length} accounts`, value: String(set.size), unit: 'owners', coverage: `${accts.length} largest token accounts`, caveats: ['An owner address can be a program or vault, not a person'] }, role));
      } catch {
        /* optional */
      }
      return r;
    });
    recs.forEach((r) => ctx.ledger.grant(r.id, role));
    out.push(...recs);
  } catch (e) {
    rpcError = e instanceof ProviderFailure ? e : new ProviderFailure('unknown', 'RPC failure');
  }
  // CoinGecko holder statistics, if the plan returns them.
  try {
    const recs = await memo(ctx, 'cg_info', async () => {
      const { data, fetchedAt, endpoint } = await ctx.cg.get<CgInfo>(cgPaths.info(ctx.mint), ctx.signal);
      const h = data.data?.attributes?.holders;
      const r: Evidence[] = [];
      const b = { provider: 'coingecko' as const, sourceUrl: tokenPageUrl(ctx.mint), endpointLabel: `${ctx.cg.label} · GET ${endpoint}`, fetchedAt, tool: 'account_concentration' as const, observedAt: h?.last_updated ?? undefined };
      if (h && h.count != null) r.push(ctx.ledger.add({ ...b, metric: 'holders.count', label: 'Holder count (CoinGecko)', value: String(h.count), unit: 'holders', coverage: 'As reported by CoinGecko', caveats: ['Holder counts are addresses, not people'] }, role));
      const top10 = num(h?.distribution_percentage?.top_10);
      if (top10 !== null) r.push(ctx.ledger.add({ ...b, metric: 'holders.top10_pct', label: 'Top 10 holders’ share (CoinGecko)', value: top10.toFixed(2), unit: '%', coverage: 'As reported by CoinGecko', caveats: ['CoinGecko’s definition and exclusions may differ from Foton’s RPC measurement'] }, role));
      return r;
    });
    recs.forEach((r) => ctx.ledger.grant(r.id, role));
    out.push(...recs);
  } catch {
    /* holders are optional */
  }
  if (out.length === 0 && rpcError) return { ok: false, error: rpcError.code, message: rpcError.message };
  return { ok: true, evidence: out };
}

/** Arbiter: fresh price re-fetch bypassing the run cache. */
async function verifyEvidence(ctx: ToolCtx, freshCg: CgClient): Promise<ToolResult> {
  try {
    const { data, fetchedAt, endpoint } = await freshCg.get<CgToken>(cgPaths.token(ctx.mint), ctx.signal);
    const p = num(data.data?.attributes?.price_usd);
    const orig = ctx.ledger.byMetric('market.price_usd');
    const o = orig ? num(orig.value) : null;
    const drift = p !== null && o !== null && o > 0 ? ((p - o) / o) * 100 : null;
    const e = ctx.ledger.add({
      provider: 'coingecko', tool: 'verify_evidence', sourceUrl: coinPageUrl(data.data?.attributes?.coingecko_coin_id, ctx.mint),
      endpointLabel: `${freshCg.label} · GET ${endpoint} (fresh, uncached)`, fetchedAt,
      metric: 'verify.price_usd', label: 'Price re-checked at report time', value: n2s(p), unit: 'USD', coverage: 'Arbiter re-fetch',
      derivedFrom: orig ? [orig.id] : undefined,
      caveats: drift !== null ? [`Moved ${drift.toFixed(2)}% since the first read`] : [],
    }, 'arbiter');
    return { ok: true, evidence: [e] };
  } catch (e) {
    return fail(e);
  }
}

export async function runTool(tool: ToolName, role: Role | 'arbiter', ctx: ToolCtx, freshCg?: CgClient): Promise<ToolResult> {
  switch (tool) {
    case 'market_snapshot': return marketSnapshot(ctx, role);
    case 'pool_profile': return poolProfile(ctx, role);
    case 'market_history': return marketHistory(ctx, role);
    case 'mint_state': return mintState(ctx, role);
    case 'account_concentration': return accountConcentration(ctx, role);
    case 'verify_evidence': return freshCg ? verifyEvidence(ctx, freshCg) : { ok: false, error: 'unknown', message: 'No client' };
  }
}

/** Identity used to lock the run: RPC mint check + CoinGecko name/symbol. */
export async function resolveIdentity(ctx: ToolCtx): Promise<{ token: TokenIdentity; error?: string }> {
  const token: TokenIdentity = { mint: ctx.mint, name: null, symbol: null, imageUrl: null, decimals: null, tokenProgram: null };
  let rpcOk = false;
  let rpcErr: string | undefined;
  try {
    const { result } = await mintStateFetch(ctx);
    const v = result.value;
    if (!v) return { token, error: 'not_found' };
    const parsed = Array.isArray(v.data) ? undefined : v.data.parsed;
    if ((v.owner !== TOKEN_PROGRAM && v.owner !== TOKEN_2022_PROGRAM) || parsed?.type !== 'mint') return { token, error: 'not_mint' };
    token.tokenProgram = v.owner === TOKEN_PROGRAM ? 'SPL Token' : 'Token-2022';
    token.decimals = parsed.info?.decimals ?? null;
    rpcOk = true;
  } catch (e) {
    rpcErr = e instanceof ProviderFailure ? e.code : 'unknown';
  }
  try {
    const { data } = await ctx.cg.get<CgToken>(cgPaths.token(ctx.mint), ctx.signal);
    const a = data.data?.attributes;
    if (a?.address === ctx.mint) {
      token.name = a.name ? cleanText(a.name, 60) : null;
      token.symbol = a.symbol ? cleanText(a.symbol, 20) : null;
      token.imageUrl = safeImage(a.image_url);
      if (token.decimals === null && typeof a.decimals === 'number') token.decimals = a.decimals;
    }
  } catch {
    /* identity name is optional */
  }
  if (!rpcOk && !token.name) return { token, error: rpcErr ?? 'unreachable' };
  return { token };
}

export function safeImage(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    if (url.protocol !== 'https:') return null;
    if (!['assets.coingecko.com', 'coin-images.coingecko.com', 'assets.geckoterminal.com'].includes(url.host)) return null;
    return url.toString();
  } catch {
    return null;
  }
}
