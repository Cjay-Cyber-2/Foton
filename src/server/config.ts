import 'server-only';

function list(v: string | undefined, fallback: string[]): string[] {
  const items = (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return items.length ? items : fallback;
}

function int(v: string | undefined, fallback: number): number {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Model IDs Foton will ever send to Gemini. Anything else is refused. */
export const FREE_TIER_MODEL_ALLOWLIST = new Set([
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3-flash',
  'gemini-3-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
]);

export function getConfig() {
  const e = process.env;
  const investigatorModels = list(e.GEMINI_INVESTIGATOR_MODELS ?? e.GEMINI_INVESTIGATOR_MODEL, [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash-lite',
  ]).filter((m) => FREE_TIER_MODEL_ALLOWLIST.has(m));
  const adjudicatorModels = list(e.GEMINI_ADJUDICATOR_MODELS ?? e.GEMINI_ADJUDICATOR_MODEL, [
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash',
  ]).filter((m) => FREE_TIER_MODEL_ALLOWLIST.has(m));
  const plan = (e.COINGECKO_PLAN ?? 'demo').toLowerCase() === 'pro' ? 'pro' : 'demo';
  return {
    geminiKey: e.GEMINI_API_KEY || null,
    investigatorModels,
    adjudicatorModels,
    maxModelCalls: Math.min(int(e.MAX_RUN_MODEL_CALLS, 12), 16),
    maxRunMs: Math.min(int(e.MAX_RUN_SECONDS, 55), 280) * 1000,
    coingecko: {
      key: e.COINGECKO_API_KEY || null,
      plan,
    },
    solanaRpcUrl: e.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    guestEnabled: (e.ENABLE_GUEST_MODE ?? 'true') !== 'false',
    guestRunsPerSession: int(e.GUEST_RUNS_PER_SESSION, 3),
    guestRunsPerIpPerHour: int(e.GUEST_RUNS_PER_IP_PER_HOUR, 6),
    sessionSecret: e.SESSION_SECRET || e.GEMINI_API_KEY || 'foton-dev-only-secret',
  };
}

export type Config = ReturnType<typeof getConfig>;
