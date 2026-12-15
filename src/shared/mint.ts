import bs58 from 'bs58';

export type MintCheck = { ok: true; mint: string } | { ok: false; reason: string };

/** Structural check: base58 string that decodes to exactly 32 bytes. */
export function checkMintFormat(input: string): MintCheck {
  const s = input.trim();
  if (!s) return { ok: false, reason: 'Enter a Solana mint address or a token name.' };
  if (s.length < 32 || s.length > 44) return { ok: false, reason: 'A Solana address is 32–44 characters long.' };
  if (!/^[1-9A-HJ-NP-Za-km-z]+$/.test(s)) return { ok: false, reason: 'That contains characters that are not used in Solana addresses (0, O, I, l).' };
  try {
    const bytes = bs58.decode(s);
    if (bytes.length !== 32) return { ok: false, reason: 'That does not decode to a 32-byte Solana public key.' };
  } catch {
    return { ok: false, reason: 'That is not valid base58.' };
  }
  return { ok: true, mint: s };
}

export function looksLikeAddress(input: string) {
  const s = input.trim();
  return s.length >= 32 && /^[1-9A-HJ-NP-Za-km-z]+$/.test(s);
}

export function shortAddr(a: string, n = 4) {
  return a.length > n * 2 + 1 ? `${a.slice(0, n)}…${a.slice(-n)}` : a;
}
