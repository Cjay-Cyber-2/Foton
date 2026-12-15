import type { ProviderError } from '@/shared/types';

export class ProviderFailure extends Error {
  constructor(
    public code: ProviderError,
    message: string,
    public status?: number,
    public retryAfterSec?: number,
  ) {
    super(message);
  }
}

export function classifyStatus(status: number): ProviderError {
  if (status === 429) return 'rate_limited';
  if (status === 404) return 'not_found';
  if (status === 401 || status === 403 || status === 402) return 'unsupported_plan';
  if (status >= 500) return 'unknown';
  return 'invalid_response';
}

/**
 * fetch with a hard timeout, JSON parsing and typed failures.
 * Never includes request headers in errors (they may carry keys).
 */
export async function fetchJson<T = unknown>(
  url: string,
  init: RequestInit & { timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<T> {
  const { timeoutMs = 9000, signal, ...rest } = init;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(new Error('timeout')), timeoutMs);
  const onAbort = () => ctl.abort(signal?.reason);
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await fetch(url, { ...rest, signal: ctl.signal, cache: 'no-store' });
    if (!res.ok) {
      const ra = Number(res.headers.get('retry-after'));
      throw new ProviderFailure(
        classifyStatus(res.status),
        `HTTP ${res.status}`,
        res.status,
        Number.isFinite(ra) && ra > 0 ? ra : undefined,
      );
    }
    try {
      return (await res.json()) as T;
    } catch {
      throw new ProviderFailure('invalid_response', 'Response was not valid JSON');
    }
  } catch (err) {
    if (err instanceof ProviderFailure) throw err;
    if (ctl.signal.aborted) {
      if (signal?.aborted) throw new ProviderFailure('unknown', 'Cancelled');
      throw new ProviderFailure('timeout', `No response within ${Math.round(timeoutMs / 1000)}s`);
    }
    throw new ProviderFailure('unknown', 'Network error');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
