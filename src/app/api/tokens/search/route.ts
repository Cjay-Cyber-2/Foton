import { NextRequest } from 'next/server';
import { getConfig } from '@/server/config';
import { makeCoinGeckoClient, cgPaths, idToAddress, type CgSearch } from '@/server/adapters/coingecko';
import { ProviderFailure } from '@/server/adapters/http';
import { cleanText } from '@/server/security/sanitize';
import { safeImage } from '@/server/agents/tools';
import { num } from '@/shared/decimal';
import type { TokenCandidate } from '@/shared/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Candidate list only. The user must confirm an exact mint; we never resolve by ticker alone. */
export async function GET(req: NextRequest) {
  const q = cleanText(req.nextUrl.searchParams.get('q') ?? '', 64);
  if (q.length < 2) return Response.json({ candidates: [] });
  const cg = makeCoinGeckoClient(getConfig().coingecko);
  try {
    const { data } = await cg.get<CgSearch>(cgPaths.search(q));
    const tokens = new Map<string, { name: string; symbol: string; image: string | null }>();
    for (const inc of data.included ?? []) {
      if (inc.type !== 'token') continue;
      const addr = idToAddress(inc.id) ?? inc.attributes?.address ?? null;
      if (addr) tokens.set(addr, { name: cleanText(inc.attributes?.name ?? '', 60), symbol: cleanText(inc.attributes?.symbol ?? '', 20), image: safeImage(inc.attributes?.image_url) });
    }
    const best = new Map<string, TokenCandidate>();
    for (const p of data.data ?? []) {
      const mint = idToAddress(p.relationships?.base_token?.data?.id);
      if (!mint) continue;
      const t = tokens.get(mint);
      const reserve = num(p.attributes?.reserve_in_usd);
      const prev = best.get(mint);
      if (prev && (num(prev.topPoolReserveUsd) ?? 0) >= (reserve ?? 0)) continue;
      best.set(mint, {
        mint, name: t?.name || cleanText(p.attributes?.name?.split('/')[0] ?? 'Unknown', 60), symbol: t?.symbol ?? '',
        imageUrl: t?.image ?? null, topPoolName: cleanText(p.attributes?.name ?? '', 60) || null,
        topPoolReserveUsd: reserve === null ? null : String(Math.round(reserve)), source: 'coingecko-search',
      });
    }
    const candidates = [...best.values()].sort((a, b) => (num(b.topPoolReserveUsd) ?? 0) - (num(a.topPoolReserveUsd) ?? 0)).slice(0, 8);
    return Response.json({ candidates, source: cg.label, fetchedAt: new Date().toISOString() }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    const code = e instanceof ProviderFailure ? e.code : 'unknown';
    return Response.json({ candidates: [], error: code, message: code === 'rate_limited' ? 'CoinGecko search is rate limited right now. Paste the exact mint address instead.' : 'Search is unavailable right now. Paste the exact mint address instead.' }, { status: 200 });
  }
}
