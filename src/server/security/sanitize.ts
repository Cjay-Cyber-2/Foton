/** Strip control chars, angle brackets and zero-width chars; collapse whitespace; cap length. */
export function cleanText(s: string, max = 400): string {
  return String(s)
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁠-⁤﻿]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Remove anything that looks like a credential from free text before logging. */
export function redact(s: string): string {
  return s
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[redacted-key]')
    .replace(/CG-[0-9A-Za-z]{10,}/g, '[redacted-key]')
    .replace(/(api[-_]?key|key)=([^&\s]+)/gi, '$1=[redacted]');
}

/** Heuristic flags for instruction-like content arriving from untrusted data. */
export function looksLikeInjection(s: string): boolean {
  return /(ignore (all|previous|the above)|system prompt|you are now|disregard|act as|developer mode)/i.test(s);
}
