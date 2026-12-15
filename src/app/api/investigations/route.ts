import { NextRequest } from 'next/server';
import { InvestigationRequest, type RunEvent } from '@/shared/types';
import { checkMintFormat } from '@/shared/mint';
import { getConfig } from '@/server/config';
import { investigate } from '@/server/agents/coordinator';
import { readCounter, writeCounter, COOKIE, ipAllow, hashIp, clientIp, acquireSlot, releaseSlot, BYOK_RE } from '@/server/security/quota';
import { redact } from '@/server/security/sanitize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function json(status: number, body: unknown, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra } });
}

export async function POST(req: NextRequest) {
  // Same-origin only.
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) return json(403, { code: 'origin', message: 'Cross-origin requests are not allowed.' });
  const len = Number(req.headers.get('content-length') ?? '0');
  if (len > 4096) return json(413, { code: 'too_large', message: 'Request too large.' });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { code: 'bad_request', message: 'Invalid JSON.' });
  }
  const parsed = InvestigationRequest.safeParse(body);
  if (!parsed.success) return json(400, { code: 'bad_request', message: 'Provide a Solana mint address.' });
  const mintCheck = checkMintFormat(parsed.data.mint);
  if (!mintCheck.ok) return json(400, { code: 'invalid_mint', message: mintCheck.reason });

  const cfg = getConfig();
  const byok = parsed.data.geminiKey?.trim();
  if (byok && !BYOK_RE.test(byok)) return json(400, { code: 'invalid_key_format', message: 'That does not look like a Gemini API key.' });
  const keyMode: 'guest' | 'byok' = byok ? 'byok' : 'guest';
  const key = byok || cfg.geminiKey;
  if (!key) return json(503, { code: 'no_shared_key', message: 'The shared AI key is not configured on this deployment. Add your own Gemini key in Settings to run an investigation.' });
  if (keyMode === 'guest' && !cfg.guestEnabled) return json(503, { code: 'guest_disabled', message: 'Guest mode is paused. Add your own Gemini key in Settings.' });

  const ipH = hashIp(clientIp(req.headers), cfg.sessionSecret);
  const counter = readCounter(req.cookies.get(COOKIE)?.value, cfg.sessionSecret);
  if (keyMode === 'guest' && counter.n >= cfg.guestRunsPerSession)
    return json(429, { code: 'guest_session_quota', message: `You've used today's ${cfg.guestRunsPerSession} guest investigations in this browser. Add your own Gemini key in Settings, or open a saved report.` });
  if (!ipAllow(ipH, keyMode === 'guest' ? cfg.guestRunsPerIpPerHour : cfg.guestRunsPerIpPerHour * 3))
    return json(429, { code: 'ip_quota', message: 'Too many investigations from this network in the last hour. Please try again later.' });
  if (!acquireSlot()) return json(429, { code: 'busy', message: 'Foton is running several investigations right now. Try again in a moment.' });

  const setCookie = keyMode === 'guest' ? writeCounter({ d: counter.d, n: counter.n + 1 }, cfg.sessionSecret) : undefined;
  const runId = crypto.randomUUID();
  const encoder = new TextEncoder();
  const ctl = new AbortController();
  const deadline = setTimeout(() => ctl.abort(new Error('deadline')), cfg.maxRunMs);
  req.signal.addEventListener('abort', () => ctl.abort(new Error('client')), { once: true });

  let seq = 0;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const write = (e: Omit<RunEvent, 'seq' | 'at' | 'runId'> | RunEvent) => {
        if (closed) return;
        const ev = { ...e, seq: ++seq, at: new Date().toISOString(), runId } as RunEvent;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(ev) + '\n'));
        } catch {
          closed = true;
        }
      };
      const heartbeat = setInterval(() => {
        if (!closed) try { controller.enqueue(encoder.encode('\n')); } catch { closed = true; }
      }, 8000);
      try {
        const out = await investigate({ mint: mintCheck.mint, geminiKey: key, keyMode, cfg, signal: ctl.signal, emit: write as never, runId });
        if ('report' in out) write({ type: 'report.ready', report: out.report } as never);
        else if (out.failed.code === 'cancelled') write({ type: ctl.signal.reason instanceof Error && ctl.signal.reason.message === 'deadline' ? 'run.failed' : 'run.cancelled', code: 'deadline', message: 'The investigation ran out of time.', retryable: true } as never);
        else write({ type: 'run.failed', ...out.failed } as never);
      } catch (err) {
        console.error('[foton] run error', runId, redact(String((err as Error)?.message ?? err)));
        write({ type: 'run.failed', code: 'internal', message: 'Something went wrong on our side. Nothing was charged; please try again.', retryable: true } as never);
      } finally {
        clearInterval(heartbeat);
        clearTimeout(deadline);
        releaseSlot();
        if (!closed) {
          closed = true;
          try { controller.close(); } catch { /* already closed */ }
        }
      }
    },
    cancel() {
      ctl.abort(new Error('client'));
    },
  });

  const headers: Record<string, string> = {
    'content-type': 'application/x-ndjson; charset=utf-8',
    'cache-control': 'no-store, no-transform',
    'x-accel-buffering': 'no',
    'x-foton-run': runId,
  };
  if (setCookie) headers['set-cookie'] = setCookie;
  return new Response(stream, { status: 200, headers });
}
