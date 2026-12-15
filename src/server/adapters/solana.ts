import 'server-only';
import { fetchJson, ProviderFailure } from './http';

/** Read-only allowlist. Foton never signs or sends transactions. */
const ALLOWED = new Set(['getAccountInfo', 'getTokenSupply', 'getTokenLargestAccounts', 'getMultipleAccounts', 'getSlot']);

export const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

type RpcResp<T> = { result?: T; error?: { code: number; message: string } };

export type RpcContext = { slot: number };

export type ParsedMint = {
  context: RpcContext;
  value: null | {
    owner: string;
    data:
      | {
          program?: string;
          parsed?: {
            type?: string;
            info?: {
              decimals?: number;
              freezeAuthority?: string | null;
              mintAuthority?: string | null;
              isInitialized?: boolean;
              supply?: string;
              extensions?: Array<{ extension?: string; state?: Record<string, unknown> }>;
            };
          };
        }
      | [string, string];
  };
};

export type LargestAccounts = {
  context: RpcContext;
  value: Array<{ address: string; amount: string; decimals: number; uiAmountString?: string }>;
};

export type TokenSupply = { context: RpcContext; value: { amount: string; decimals: number; uiAmountString?: string } };

export type ParsedTokenAccounts = {
  context: RpcContext;
  value: Array<null | {
    owner: string;
    data: { parsed?: { type?: string; info?: { owner?: string; mint?: string; tokenAmount?: { amount?: string } } } } | [string, string];
  }>;
};

export function makeSolanaClient(rpcUrl: string) {
  let id = 0;
  async function call<T>(method: string, params: unknown[], signal?: AbortSignal): Promise<{ result: T; fetchedAt: string }> {
    if (!ALLOWED.has(method)) throw new ProviderFailure('unsupported_plan', `Method ${method} not allowed`);
    const body = JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params });
    const json = await fetchJson<RpcResp<T>>(rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      signal,
      timeoutMs: 10000,
    });
    if (json.error) {
      const msg = String(json.error.message ?? '').slice(0, 160);
      // Public RPC returns -32010/-32601 style errors for disabled/heavy methods, 429 via HTTP.
      const code = /rate|429|too many/i.test(msg)
        ? 'rate_limited'
        : /not (found|available)|disabled|excluded|unsupported/i.test(msg) || json.error.code === -32601
          ? 'unsupported_plan'
          : /invalid param|not a token mint|could not find/i.test(msg)
            ? 'not_found'
            : 'unknown';
      throw new ProviderFailure(code, `RPC ${json.error.code}: ${msg}`);
    }
    if (json.result === undefined) throw new ProviderFailure('invalid_response', 'Empty RPC result');
    return { result: json.result, fetchedAt: new Date().toISOString() };
  }

  return {
    rpcLabel: safeRpcLabel(rpcUrl),
    getMint: (mint: string, signal?: AbortSignal) =>
      call<ParsedMint>('getAccountInfo', [mint, { encoding: 'jsonParsed', commitment: 'confirmed' }], signal),
    getSupply: (mint: string, signal?: AbortSignal) => call<TokenSupply>('getTokenSupply', [mint, { commitment: 'confirmed' }], signal),
    getLargest: (mint: string, signal?: AbortSignal) =>
      call<LargestAccounts>('getTokenLargestAccounts', [mint, { commitment: 'confirmed' }], signal),
    getAccounts: (addrs: string[], signal?: AbortSignal) =>
      call<ParsedTokenAccounts>('getMultipleAccounts', [addrs.slice(0, 20), { encoding: 'jsonParsed', commitment: 'confirmed' }], signal),
  };
}

/** Only the host is shown publicly, so a keyed RPC URL never leaks. */
export function safeRpcLabel(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return 'solana-rpc';
  }
}

export function explorerAddressUrl(addr: string) {
  return `https://explorer.solana.com/address/${addr}`;
}
