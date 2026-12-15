import { NextRequest } from 'next/server';
import { preflight, GeminiError } from '@/server/adapters/gemini';
import { getConfig } from '@/server/config';
import { BYOK_RE, ipAllow, hashIp, clientIp } from '@/server/security/quota';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const H = { 'cache-control': 'no-store' };

/** Tests a user's Gemini key with one tiny generation. The key is not stored or logged. */
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) return Response.json({ ok: false, message: 'Cross-origin requests are not allowed.' }, { status: 403, headers: H });
  const cfg = getConfig();
  if (!ipAllow(hashIp('keytest|' + clientIp(req.headers), cfg.sessionSecret), 10)) return Response.json({ ok: false, message: 'Too many key tests. Try again later.' }, { status: 429, headers: H });
  let key = '';
  try {
    key = String(((await req.json()) as { key?: unknown }).key ?? '').trim();
  } catch {
    /* ignore */
  }
  if (!BYOK_RE.test(key)) return Response.json({ ok: false, message: 'That does not look like a Gemini API key.' }, { status: 400, headers: H });
  try {
    const model = await preflight(key, cfg.investigatorModels);
    return Response.json({ ok: true, model }, { headers: H });
  } catch (e) {
    const g = e instanceof GeminiError ? e : null;
    const message =
      g?.code === 'invalid_key' ? 'Google rejected this key.'
      : g?.code === 'quota' ? 'This key works but its project quota is used up right now.'
      : g?.code === 'model_unavailable' ? 'This key cannot use the free-tier models Foton is configured for.'
      : 'Could not reach Gemini to test this key.';
    return Response.json({ ok: false, code: g?.code ?? 'unknown', message }, { status: 200, headers: H });
  }
}
