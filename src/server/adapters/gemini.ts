import 'server-only';
import { FREE_TIER_MODEL_ALLOWLIST } from '../config';

/**
 * Minimal Gemini Developer API client (REST, v1beta generateContent) with
 * JSON-schema constrained output. The key travels only in the x-goog-api-key
 * header and is never logged or echoed.
 */

export type GeminiErrorCode = 'invalid_key' | 'quota' | 'model_unavailable' | 'timeout' | 'bad_output' | 'cancelled' | 'unknown' | 'budget';

export class GeminiError extends Error {
  constructor(public code: GeminiErrorCode, message: string, public retryAfterSec?: number) {
    super(message);
  }
}

export type CallStats = { calls: number; max: number; modelsUsed: Record<string, string> };

export type GenerateArgs = {
  key: string;
  models: string[];
  system: string;
  user: string;
  schema: Record<string, unknown>;
  stats: CallStats;
  purpose: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  maxOutputTokens?: number;
  temperature?: number;
};

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

async function once(model: string, a: GenerateArgs): Promise<unknown> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(new Error('timeout')), a.timeoutMs ?? 25000);
  const onAbort = () => ctl.abort(a.signal?.reason);
  a.signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': a.key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: a.system }] },
        contents: [{ role: 'user', parts: [{ text: a.user }] }],
        generationConfig: {
          temperature: a.temperature ?? 0.4,
          // Newer Flash models think before answering and those tokens count against this cap,
          // so a tight cap truncates the JSON. Keep a generous floor; the free tier does not bill it.
          maxOutputTokens: Math.max(a.maxOutputTokens ?? 2048, 4096),
          responseMimeType: 'application/json',
          responseSchema: a.schema,
        },
      }),
      signal: ctl.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      const ra = Number(res.headers.get('retry-after'));
      let reason = '';
      try {
        const j = (await res.json()) as { error?: { status?: string; message?: string } };
        reason = `${j.error?.status ?? ''} ${j.error?.message ?? ''}`;
      } catch {
        /* ignore */
      }
      if (res.status === 429) throw new GeminiError('quota', 'Gemini quota reached', Number.isFinite(ra) && ra > 0 ? ra : undefined);
      if (res.status === 400 && /API_KEY_INVALID|API key not valid/i.test(reason)) throw new GeminiError('invalid_key', 'The Gemini API key was rejected');
      if (res.status === 401 || res.status === 403) throw new GeminiError('invalid_key', 'The Gemini API key is not authorised for this model');
      if (res.status === 404 || (res.status === 400 && /model|not found|not supported/i.test(reason))) throw new GeminiError('model_unavailable', `Model ${model} is not available to this key`);
      throw new GeminiError('unknown', `Gemini returned HTTP ${res.status}`);
    }
    const j = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> }; finishReason?: string }> };
    const text = j.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('') ?? '';
    try {
      return JSON.parse(text);
    } catch {
      throw new GeminiError('bad_output', 'Model returned malformed JSON');
    }
  } catch (e) {
    if (e instanceof GeminiError) throw e;
    if (a.signal?.aborted) throw new GeminiError('cancelled', 'Cancelled');
    if (ctl.signal.aborted) throw new GeminiError('timeout', 'Gemini did not respond in time');
    throw new GeminiError('unknown', 'Network error reaching Gemini');
  } finally {
    clearTimeout(timer);
    a.signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * Try allowlisted models in order. Counts every request against the run budget.
 * Falls through to the next model only for model_unavailable / bad_output / timeout
 * (never for invalid_key; quota moves on only if another model remains).
 */
/** Models that answered 404/not-supported recently. A 404 costs no quota, so skip them for a while. */
const UNAVAILABLE = new Map<string, number>();
const UNAVAILABLE_MS = 10 * 60 * 1000;

export async function generateJson<T>(a: GenerateArgs): Promise<{ data: T; model: string }> {
  const allowed = a.models.filter((m) => FREE_TIER_MODEL_ALLOWLIST.has(m));
  const now = Date.now();
  const fresh = allowed.filter((m) => (UNAVAILABLE.get(m) ?? 0) < now);
  const models = fresh.length ? fresh : allowed;
  if (!models.length) throw new GeminiError('model_unavailable', 'No allowlisted model configured');
  let last: GeminiError | null = null;
  // The most telling failure: a model that answered badly says more than a fallback that does not exist.
  let telling: GeminiError | null = null;
  for (const model of models) {
    if (a.stats.calls >= a.stats.max) throw new GeminiError('budget', 'Model call budget for this run is used up');
    a.stats.calls++;
    try {
      const data = (await once(model, a)) as T;
      a.stats.modelsUsed[a.purpose] = model;
      return { data, model };
    } catch (e) {
      const err = e as GeminiError;
      last = err;
      if (err.code === 'invalid_key' || err.code === 'cancelled') throw err;
      if (err.code === 'model_unavailable') {
        // A missing model generated nothing, so it does not count against the run budget.
        a.stats.calls--;
        UNAVAILABLE.set(model, Date.now() + UNAVAILABLE_MS);
      } else if (!telling || telling.code !== 'quota') {
        telling = err;
      }
      if (err.code === 'quota' && model === models[models.length - 1]) throw err;
      // otherwise try next model
    }
  }
  // Only report "no model available" when every model really was unavailable; otherwise one
  // missing fallback would be mistaken for a dead key and stop the whole run.
  throw telling ?? last ?? new GeminiError('unknown', 'Gemini call failed');
}

/** Minimal generation to prove a key + model actually generate (not just list). */
export async function preflight(key: string, models: string[], signal?: AbortSignal) {
  const stats: CallStats = { calls: 0, max: models.length, modelsUsed: {} };
  const { model } = await generateJson<{ ok: boolean }>({
    key,
    models,
    system: 'Reply with the JSON object {"ok": true}.',
    user: 'ping',
    schema: { type: 'OBJECT', properties: { ok: { type: 'BOOLEAN' } }, required: ['ok'] },
    stats,
    purpose: 'preflight',
    signal,
    timeoutMs: 12000,
    maxOutputTokens: 256,
    temperature: 0,
  });
  return model;
}
