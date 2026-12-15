import 'server-only';
import { fetchJson, ProviderFailure } from './http';
import type { Config } from '../config';

/**
 * CoinGecko on-chain adapter.
 *  - With a CoinGecko API key: https://api.coingecko.com/api/v3/onchain (Demo) or
 *    https://pro-api.coingecko.com/api/v3/onchain (Pro), key sent in a header.
 *  - Without a key: GeckoTerminal's public API (https://api.geckoterminal.com/api/v2),
 *    CoinGecko's on-chain DEX data product. Same JSON:API schema.
 * Only fixed hosts and validated path segments are ever requested.
 */

export type CgSource = 'coingecko-api' | 'geckoterminal-public';

export type CgClient = {
  source: CgSource;
  label: string;
  get<T>(path: string, signal?: AbortSignal): Promise<{ data: T; fetchedAt: string; endpoint: string }>;
};

const SAFE_SEGMENT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function assertSafeAddress(addr: string) {
  if (!SAFE_SEGMENT.test(addr)) throw new ProviderFailure('invalid_response', 'Unsafe address segment');
}

export function makeCoinGeckoClient(cfg: Config['coingecko']): CgClient {
  const cache = new Map<string, Promise<{ data: unknown; fetchedAt: string; endpoint: string }>>();
  const hasKey = Boolean(cfg.key);
  const base = hasKey
    ? cfg.plan === 'pro'
      ? 'https://pro-api.coingecko.com/api/v3/onchain'
      : 'https://api.coingecko.com/api/v3/onchain'
    : 'https://api.geckoterminal.com/api/v2';
  const headers: Record<string, string> = { accept: 'application/json' };
  if (hasKey) headers[cfg.plan === 'pro' ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key'] = cfg.key!;
  else headers.accept = 'application/json;version=20230302';

  return {
    source: hasKey ? 'coingecko-api' : 'geckoterminal-public',
    label: hasKey ? `CoinGecko API (${cfg.plan})` : 'CoinGecko · GeckoTerminal public API',
    async get<T>(path: string, signal?: AbortSignal) {
      const endpoint = (hasKey ? '/api/v3/onchain' : '/api/v2') + path.split('?')[0];
      if (!cache.has(path)) {
        cache.set(
          path,
          (async () => {
            const data = await fetchJson(base + path, { headers, signal, timeoutMs: 9000 });
            return { data, fetchedAt: new Date().toISOString(), endpoint };
          })(),
        );
      }
      try {
        return (await cache.get(path)!) as { data: T; fetchedAt: string; endpoint: string };
      } catch (e) {
        cache.delete(path);
        throw e;
      }
    },
  };
}

// ---------- typed shapes (subset we read) ----------

type Win = { m5?: string | number | null; h1?: string | number | null; h6?: string | number | null; h24?: string | number | null };
type Tx = { buys?: number; sells?: number; buyers?: number; sellers?: number };

export type CgToken = {
  data?: {
    id?: string;
    attributes?: {
      address?: string;
      name?: string | null;
      symbol?: string | null;
      image_url?: string | null;
      coingecko_coin_id?: string | null;
      decimals?: number | null;
      total_supply?: string | null;
      price_usd?: string | null;
      fdv_usd?: string | null;
      total_reserve_in_usd?: string | null;
      volume_usd?: Win | null;
      market_cap_usd?: string | null;
    };
  };
};

export type CgPool = {
  id?: string;
  attributes?: {
    address?: string;
    name?: string;
    pool_created_at?: string | null;
    base_token_price_usd?: string | null;
    reserve_in_usd?: string | null;
    fdv_usd?: string | null;
    market_cap_usd?: string | null;
    price_change_percentage?: Win | null;
    transactions?: { m5?: Tx; h1?: Tx; h6?: Tx; h24?: Tx } | null;
    volume_usd?: Win | null;
  };
  relationships?: {
    base_token?: { data?: { id?: string } };
    quote_token?: { data?: { id?: string } };
    dex?: { data?: { id?: string } };
  };
};

export type CgPools = { data?: CgPool[] };

export type CgInfo = {
  data?: {
    attributes?: {
      gt_score?: number | null;
      mint_authority?: string | null;
      freeze_authority?: string | null;
      holders?: {
        count?: number | null;
        distribution_percentage?: Record<string, string | number | null> | null;
        last_updated?: string | null;
      } | null;
    };
  };
};

export type CgOhlcv = { data?: { attributes?: { ohlcv_list?: Array<[number, number, number, number, number, number]> } } };

export type CgSearch = {
  data?: CgPool[];
  included?: Array<{ id?: string; type?: string; attributes?: { address?: string; name?: string; symbol?: string; image_url?: string | null } }>;
};

export const cgPaths = {
  token: (mint: string) => (assertSafeAddress(mint), `/networks/solana/tokens/${mint}`),
  pools: (mint: string) => (assertSafeAddress(mint), `/networks/solana/tokens/${mint}/pools?page=1`),
  info: (mint: string) => (assertSafeAddress(mint), `/networks/solana/tokens/${mint}/info`),
  ohlcv: (pool: string, mint: string) => (
    assertSafeAddress(pool),
    assertSafeAddress(mint),
    `/networks/solana/pools/${pool}/ohlcv/day?aggregate=1&limit=30&currency=usd&token=${mint}`
  ),
  search: (q: string) => `/search/pools?query=${encodeURIComponent(q.slice(0, 64))}&network=solana&include=base_token&page=1`,
};

export function tokenPageUrl(mint: string) {
  return `https://www.geckoterminal.com/solana/tokens/${mint}`;
}
export function poolPageUrl(pool: string) {
  return `https://www.geckoterminal.com/solana/pools/${pool}`;
}
export function coinPageUrl(id: string | null | undefined, mint: string) {
  return id && /^[a-z0-9-]{1,80}$/.test(id) ? `https://www.coingecko.com/en/coins/${id}` : tokenPageUrl(mint);
}

/** "solana_<address>" -> "<address>" */
export function idToAddress(id: string | undefined | null): string | null {
  if (!id) return null;
  const i = id.indexOf('_');
  const a = i >= 0 ? id.slice(i + 1) : id;
  return SAFE_SEGMENT.test(a) ? a : null;
}
