import 'server-only';
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

/**
 * Guest fair-use limits without a database:
 *  1. A signed, HttpOnly cookie counts runs per browser per day.
 *  2. A per-instance, in-memory limiter counts runs per hashed IP per hour.
 * Serverless instances do not share memory, so (2) is best-effort; Gemini's own
 * per-project 429 remains the hard ceiling and is surfaced honestly to users.
 */

export const COOKIE = 'foton_q';

type Payload = { d: string; n: number };

function sign(p: string, secret: string) {
  return createHmac('sha256', secret).update(p).digest('base64url');
}

export function readCounter(cookie: string | undefined, secret: string): Payload {
  const today = new Date().toISOString().slice(0, 10);
  if (!cookie) return { d: today, n: 0 };
  const [body, sig] = cookie.split('.');
  if (!body || !sig) return { d: today, n: 0 };
  const expect = sign(body, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { d: today, n: 0 };
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString()) as Payload;
    if (p.d !== today || typeof p.n !== 'number') return { d: today, n: 0 };
    return p;
  } catch {
    return { d: today, n: 0 };
  }
}

export function writeCounter(p: Payload, secret: string) {
  const body = Buffer.from(JSON.stringify(p)).toString('base64url');
  return `${COOKIE}=${body}.${sign(body, secret)}; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=86400`;
}

const ipHits = new Map<string, number[]>();

export function hashIp(ip: string, secret: string) {
  return createHash('sha256').update(secret + '|' + ip).digest('hex').slice(0, 24);
}

export function ipAllow(ipHash: string, perHour: number): boolean {
  const now = Date.now();
  const hits = (ipHits.get(ipHash) ?? []).filter((t) => now - t < 3600_000);
  if (hits.length >= perHour) {
    ipHits.set(ipHash, hits);
    return false;
  }
  hits.push(now);
  ipHits.set(ipHash, hits);
  if (ipHits.size > 5000) ipHits.clear();
  return true;
}

let active = 0;
export const MAX_CONCURRENT = 4;
export function acquireSlot() {
  if (active >= MAX_CONCURRENT) return false;
  active++;
  return true;
}
export function releaseSlot() {
  active = Math.max(0, active - 1);
}

export function clientIp(h: Headers) {
  return (h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || 'unknown').trim();
}

export const BYOK_RE = /^[A-Za-z0-9_\-]{30,120}$/;
