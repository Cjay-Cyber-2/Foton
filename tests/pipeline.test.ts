/**
 * End-to-end pipeline test with MOCKED providers. These fixtures are synthetic
 * shapes copied from the documented CoinGecko/GeckoTerminal, Solana JSON-RPC and
 * Gemini response formats. They are not a real investigation of any token.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { investigate } from '@/server/agents/coordinator';
import type { RunEvent } from '@/shared/types';

const MINT = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';
const POOL = 'C1MgLojNLWBKADvu9BHdtgzz1oZX4dZ5zGdGcgvvW8Wz';
const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';

type Mode = { gemini: 'ok' | 'quota' | 'agree'; rpc: 'ok' | 'down' };

function cfg() {
  return {
    geminiKey: 'test-key', investigatorModels: ['gemini-2.5-flash-lite'], adjudicatorModels: ['gemini-2.5-flash'],
    maxModelCalls: 8, maxRunMs: 30000, coingecko: { key: null, plan: 'demo' as const }, solanaRpcUrl: 'https://rpc.test',
    guestEnabled: true, guestRunsPerSession: 3, guestRunsPerIpPerHour: 6, sessionSecret: 's',
  };
}

function ids(text: string) {
  return [...new Set(text.match(/E-[a-z0-9]{5}/g) ?? [])];
}

function geminiReply(body: any, mode: Mode) {
  const sys: string = body.systemInstruction.parts[0].text;
  const user: string = body.contents[0].parts[0].text;
  const props = Object.keys(body.generationConfig.responseSchema.properties);
  const evIds = ids(user);
  if (props.includes('steps')) {
    const tools = [...user.matchAll(/^- (\w+):/gm)].map((m) => m[1]).slice(0, 3);
    return { steps: tools.map((t) => ({ tool: t, why: `Run ${t}` })) };
  }
  if (props.includes('findings')) {
    const role = /Probe/.test(sys) ? 'risk' : 'support';
    return { findings: [
      { title: role === 'risk' ? 'Freeze authority present' : 'Active trading', observation: 'The evidence shows activity.', interpretation: 'Context for a newcomer.', evidenceIds: evIds.slice(0, 2), direction: role, limitations: ['Single snapshot'], confidence: 'supported' },
      { title: 'Invented citation', observation: 'Made up.', interpretation: '', evidenceIds: ['E-zzzzz'], direction: 'context', limitations: [], confidence: 'supported' },
    ] };
  }
  if (props.includes('targetFindingId')) {
    const lid = user.match(/\[(L-[a-z0-9]{5})\]/)?.[1] ?? '';
    return mode.gemini === 'agree'
      ? { mode: 'agreement', targetFindingId: lid, issue: 'No conflict', challenge: 'Fair reading.', evidenceIds: evIds.slice(0, 1) }
      : { mode: 'challenge', targetFindingId: lid, issue: 'Volume is not depth', challenge: 'Trading activity does not show exit capacity.', evidenceIds: evIds.slice(0, 2) };
  }
  if (props.includes('stance')) return { stance: 'qualify', response: 'Agreed that volume is not depth.', evidenceIds: evIds.slice(0, 1) };
  if (props.includes('summary')) {
    const did = user.match(/\[(X-[a-z0-9]{5})\]/)?.[1];
    return { summary: 'Both sides are visible in the evidence.', evidenceIds: evIds.slice(0, 3), disputeResolutions: did ? [{ disputeId: did, resolution: 'contested', explanation: 'Both can be true.' }] : [], unknowns: ['Circulating supply'] };
  }
  if (props.includes('ok')) return { ok: true };
  return {};
}

function install(mode: Mode) {
  let geminiCalls = 0;
  const f = vi.fn(async (url: string, init: any) => {
    const u = String(url);
    const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
    if (u.includes('generativelanguage.googleapis.com')) {
      geminiCalls++;
      expect(u).not.toContain('key=');
      expect(init.headers['x-goog-api-key']).toBe('test-key');
      if (mode.gemini === 'quota') return J({ error: { status: 'RESOURCE_EXHAUSTED' } }, 429);
      const out = geminiReply(JSON.parse(init.body), mode);
      return J({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] });
    }
    if (u.startsWith('https://rpc.test')) {
      if (mode.rpc === 'down') return J({}, 503);
      const b = JSON.parse(init.body);
      const ctx = { slot: 300000000 };
      switch (b.method) {
        case 'getAccountInfo': return J({ result: { context: ctx, value: { owner: TOKEN_PROGRAM, data: { program: 'spl-token', parsed: { type: 'mint', info: { decimals: 6, supply: '10000000000000000', mintAuthority: null, freezeAuthority: 'Freeze1111111111111111111111111111111111111', isInitialized: true } } } } } });
        case 'getTokenSupply': return J({ result: { context: ctx, value: { amount: '10000000000000000', decimals: 6 } } });
        case 'getTokenLargestAccounts': return J({ result: { context: { slot: 300000001 }, value: Array.from({ length: 20 }, (_, i) => ({ address: `Acct${String(i).padStart(2, '0')}11111111111111111111111111111111111`.slice(0, 44), amount: String(1000000000000000 - i * 30000000000000), decimals: 6 })) } });
        case 'getMultipleAccounts': return J({ result: { context: ctx, value: b.params[0].map((_: string, i: number) => ({ owner: TOKEN_PROGRAM, data: { parsed: { type: 'account', info: { owner: `Owner${i % 7}` } } } })) } });
      }
      return J({ error: { code: -32601, message: 'Method not found' } });
    }
    if (u.includes('api.geckoterminal.com')) {
      if (u.includes('/search/')) return J({ data: [] });
      if (u.includes('/ohlcv/')) return J({ data: { attributes: { ohlcv_list: Array.from({ length: 30 }, (_, i) => [1765000000 - i * 86400, 1, 1, 1, 0.5 + i * 0.01, 100]) } } });
      if (u.endsWith('/info')) return J({ data: { attributes: { holders: { count: 812345, distribution_percentage: { top_10: '41.2' } } } } });
      if (u.includes('/pools')) return J({ data: [{ id: `solana_${POOL}`, attributes: { address: POOL, name: 'JUP / SOL', pool_created_at: '2024-01-31T00:00:00Z', reserve_in_usd: '8123456.7', volume_usd: { h24: '15234567.1' }, price_change_percentage: { h24: '-3.21' }, transactions: { h24: { buys: 5012, sells: 4880, buyers: 2100, sellers: 1990 } } }, relationships: { base_token: { data: { id: `solana_${MINT}` } }, quote_token: { data: { id: 'solana_So11111111111111111111111111111111111111112' } }, dex: { data: { id: 'meteora' } } } }] });
      return J({ data: { id: `solana_${MINT}`, attributes: { address: MINT, name: 'Jupiter', symbol: 'JUP', decimals: 6, price_usd: '0.5123', volume_usd: { h24: '45000000' }, market_cap_usd: null, fdv_usd: '5123000000', total_reserve_in_usd: '30000000', coingecko_coin_id: 'jupiter-exchange-solana' } } });
    }
    throw new Error('unexpected host ' + u);
  });
  vi.stubGlobal('fetch', f);
  return { calls: () => geminiCalls };
}

async function run(mode: Mode) {
  const h = install(mode);
  const events: RunEvent[] = [];
  let seq = 0;
  const out = await investigate({ mint: MINT, geminiKey: 'test-key', keyMode: 'guest', cfg: cfg() as any, signal: new AbortController().signal, emit: (e: any) => events.push({ ...e, seq: ++seq }) });
  return { out, events, geminiCalls: h.calls() };
}

describe('investigation pipeline (mocked providers)', () => {
  beforeEach(() => vi.unstubAllGlobals());

  it('runs both investigators, cross-examines and reconciles within budget', async () => {
    const { out, events, geminiCalls } = await run({ gemini: 'ok', rpc: 'ok' });
    expect('report' in out).toBe(true);
    if (!('report' in out)) return;
    const r = out.report;
    expect(r.state).toBe('complete');
    expect(r.advocate.length).toBe(1); // invented-citation finding rejected
    expect(r.skeptic.length).toBe(1);
    expect(r.disputes[0].resolution).toBe('contested');
    expect(r.disputes[0].responseStance).toBe('qualify');
    expect(r.synthesisBy).toBe('model');
    expect(geminiCalls).toBeLessThanOrEqual(8);
    expect(r.modelCalls).toBe(geminiCalls);
    // every cited ID exists in the ledger
    const all = new Set(r.evidence.map((e) => e.id));
    for (const f of [...r.advocate, ...r.skeptic]) for (const id of f.evidenceIds) expect(all.has(id)).toBe(true);
    // market cap null -> unavailable, not zero
    const mc = r.evidence.find((e) => e.metric === 'market.market_cap_usd')!;
    expect(mc.value).toBeNull();
    expect(mc.status).toBe('unavailable');
    // concentration computed exactly: top10 = sum(1e15 - i*3e13, i<10) / 1e16
    const t10 = r.evidence.find((e) => e.metric === 'chain.top10_share_pct')!;
    expect(t10.value).toBe('86.50');
    expect(t10.caveats.join(' ')).toMatch(/slot/);
    expect(r.checks.find((c) => c.id === 'freeze-authority')?.outcome).toBe('flag');
    expect(r.assessment).toBe('material-risks-observed');
    // events are typed and ordered
    expect(events[0].type).toBe('run.started');
    expect(events.some((e) => e.type === 'agent.phase' && e.phase === 'challenging')).toBe(true);
    expect(JSON.stringify(events)).not.toContain('test-key');
  });

  it('records honest agreement instead of a fake fight', async () => {
    const { out } = await run({ gemini: 'agree', rpc: 'ok' });
    if (!('report' in out)) throw new Error('no report');
    expect(out.report.disputes[0].resolution).toBe('agreement');
  });

  it('degrades to a labelled partial, rules-written report on 429', async () => {
    const { out, geminiCalls } = await run({ gemini: 'quota', rpc: 'ok' });
    if (!('report' in out)) throw new Error('no report');
    expect(out.report.state).toBe('partial');
    expect(out.report.synthesisBy).toBe('deterministic');
    expect(out.report.partialReasons.join(' ')).toMatch(/Shared AI quota reached/);
    expect(out.report.evidence.length).toBeGreaterThan(5);
    expect(geminiCalls).toBeLessThanOrEqual(3);
  });

  it('keeps going with CoinGecko evidence when Solana RPC is down', async () => {
    const { out } = await run({ gemini: 'ok', rpc: 'down' });
    if (!('report' in out)) throw new Error('no report');
    expect(out.report.checks.find((c) => c.id === 'mint-authority')?.outcome).toBe('unknown');
    expect(out.report.evidence.some((e) => e.provider === 'coingecko')).toBe(true);
  });
});
