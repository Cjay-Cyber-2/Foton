'use client';
import { useEffect, useRef, useState } from 'react';
import type { TokenCandidate } from '@/shared/types';
import { checkMintFormat, looksLikeAddress, shortAddr } from '@/shared/mint';
import { EXAMPLES } from '@/shared/examples';
import { fmtUsd, num } from '@/shared/decimal';

export function TokenFinder({ onConfirm, initial = '', autoFocus = false, compact = false }: { onConfirm: (mint: string, label?: string) => void; initial?: string; autoFocus?: boolean; compact?: boolean }) {
  const [q, setQ] = useState(initial);
  const [cands, setCands] = useState<TokenCandidate[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ mint: string; label?: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (autoFocus) inputRef.current?.focus(); }, [autoFocus]);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    setErr(null);
    setCands(null);
    const s = q.trim();
    if (looksLikeAddress(s)) {
      const c = checkMintFormat(s);
      if (!c.ok) return setErr(c.reason);
      return setPending({ mint: c.mint });
    }
    if (s.length < 2) return setErr('Type a token name, or paste its Solana mint address.');
    setBusy(true);
    try {
      const r = await fetch(`/api/tokens/search?q=${encodeURIComponent(s)}`, { cache: 'no-store' });
      const j = (await r.json()) as { candidates: TokenCandidate[]; message?: string };
      setCands(j.candidates);
      if (!j.candidates.length) setErr(j.message ?? 'No Solana tokens matched. Try the exact mint address.');
    } catch {
      setErr('Search is unavailable. Paste the exact mint address instead.');
    } finally {
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <div className="confirm enter" role="group" aria-labelledby="confirm-t">
        <p className="eyebrow" id="confirm-t" style={{ margin: 0 }}>Confirm the exact asset</p>
        <p className="confirm-name">{pending.label ?? 'Solana token mint'}</p>
        <p className="mono confirm-mint">{pending.mint}</p>
        <p className="meta" style={{ margin: 0 }}>Foton will verify on-chain that this address is a token mint before either investigator starts. Tickers are not unique, so always check the address.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => onConfirm(pending.mint, pending.label)} autoFocus>Start investigation</button>
          <button className="btn btn-ghost" onClick={() => setPending(null)}>Change</button>
          <a className="btn btn-quiet" href={`https://explorer.solana.com/address/${pending.mint}`} target="_blank" rel="noopener noreferrer">View on Solana Explorer ↗</a>
        </div>
      </div>
    );
  }

  return (
    <div className={`finder ${compact ? 'compact' : ''}`}>
      <form onSubmit={submit} role="search" aria-label="Find a Solana token">
        <label htmlFor="tok" className="sr-only">Token name or Solana mint address</label>
        <div className="field">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none', color: 'var(--subtle)' }}><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          <input ref={inputRef} id="tok" value={q} onChange={(e) => { setQ(e.target.value); setErr(null); }} placeholder="Paste a Solana mint, or search a token name" autoComplete="off" spellCheck={false} aria-describedby={err ? 'tok-err' : undefined} aria-invalid={err ? true : undefined} />
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Searching…' : looksLikeAddress(q) ? 'Continue' : 'Search'}</button>
        </div>
      </form>
      {err && <p id="tok-err" className="finder-err" role="alert">{err}</p>}
      {cands && cands.length > 0 && (
        <ul className="cands enter" aria-label="Matching tokens">
          {cands.map((c) => (
            <li key={c.mint}>
              <button className="cand" onClick={() => setPending({ mint: c.mint, label: `${c.name}${c.symbol ? ` (${c.symbol})` : ''}` })}>
                {c.imageUrl ? <img src={c.imageUrl} alt="" width={28} height={28} className="tok-img sm" /> : <span className="tok-img sm ph" aria-hidden="true">{c.symbol.slice(0, 1) || '?'}</span>}
                <span className="cand-name">{c.name} <span className="muted">{c.symbol}</span></span>
                <span className="mono cand-mint">{shortAddr(c.mint, 5)}</span>
                <span className="meta cand-pool">{c.topPoolName ? `${c.topPoolName} · ${fmtUsd(num(c.topPoolReserveUsd))} reserve` : ''}</span>
              </button>
            </li>
          ))}
          <li className="meta" style={{ padding: '8px 4px' }}>Candidates from CoinGecko on-chain search. Pick one, then confirm its address.</li>
        </ul>
      )}
      {!compact && (
        <div className="examples" aria-label="Examples">
          <span className="meta">Try a real token:</span>
          {EXAMPLES.map((x) => (
            <button key={x.mint} className="ex" onClick={() => setPending({ mint: x.mint, label: `${x.name} (${x.symbol})` })}>{x.symbol}</button>
          ))}
        </div>
      )}
    </div>
  );
}
