import { getConfig } from '@/server/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Sanitised readiness: which modes are configured. Never returns secrets or raw provider output. */
export async function GET() {
  const cfg = getConfig();
  return Response.json(
    {
      ok: true,
      guestMode: Boolean(cfg.geminiKey) && cfg.guestEnabled,
      byok: true,
      investigatorModels: cfg.investigatorModels,
      adjudicatorModels: cfg.adjudicatorModels,
      coingecko: cfg.coingecko.key ? `coingecko-api (${cfg.coingecko.plan})` : 'geckoterminal-public',
      solanaRpc: (() => { try { return new URL(cfg.solanaRpcUrl).host; } catch { return 'invalid'; } })(),
      guestRunsPerSession: cfg.guestRunsPerSession,
      maxModelCalls: cfg.maxModelCalls,
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}
