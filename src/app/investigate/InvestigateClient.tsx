'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TokenFinder } from '@/components/workspace/TokenFinder';
import { Workspace } from '@/components/workspace/Workspace';
import { useInvestigation } from '@/lib/useInvestigation';
import { LensAvatar, ProbeAvatar } from '@/components/agents/Avatars';
import { settingsDialog, useByokKey } from '@/lib/keystore';
import { checkMintFormat } from '@/shared/mint';
import Link from 'next/link';

export function InvestigateClient() {
  const params = useSearchParams();
  const router = useRouter();
  const { state, start, cancel, reset } = useInvestigation();
  const [mint, setMint] = useState<string | null>(null);
  const key = useByokKey();
  const started = useRef(false);

  useEffect(() => {
    const m = params.get('mint');
    if (m && !started.current && params.get('go') === '1') {
      const c = checkMintFormat(m);
      if (c.ok) {
        started.current = true;
        setMint(c.mint);
        start(c.mint);
      }
    }
  }, [params, start]);

  const go = (m: string) => {
    setMint(m);
    router.replace(`/investigate?mint=${m}`, { scroll: false });
    start(m);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (state.status === 'idle' || !mint) {
    return (
      <section className="finder-hero">
        <div className="finder-avatars" aria-hidden="true">
          <LensAvatar phase="planning" size={88} />
          <ProbeAvatar phase="planning" size={88} />
        </div>
        <h1 className="finder-title">Which token should they investigate?</h1>
        <p className="lede">Paste an exact Solana mint address or search by name. You confirm the address before anything runs.</p>
        <TokenFinder onConfirm={go} initial={params.get('mint') ?? params.get('q') ?? ''} autoFocus />
        <p className="meta" style={{ textAlign: 'center', marginTop: 20 }}>
          {key ? 'Using your Gemini key for this tab.' : 'No account, wallet or personal key needed. Runs on a shared free-tier AI quota.'}{' '}
          <button className="link-btn" onClick={() => settingsDialog.open()}>{key ? 'Change' : 'Use your own key'}</button>
        </p>
      </section>
    );
  }

  return (
    <>
      {state.status === 'failed' && state.error && (
        <div className="failure enter" role="alert">
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>{failTitle(state.error.code)}</p>
            <p style={{ margin: '6px 0 0' }}>{state.error.message}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {state.error.retryable && !['guest_session_quota', 'guest_disabled', 'no_shared_key'].includes(state.error.code) && <button className="btn btn-primary btn-sm" onClick={() => start(mint)}>Try again</button>}
            {['guest_session_quota', 'ip_quota', 'no_shared_key', 'guest_disabled'].includes(state.error.code) || /quota/i.test(state.error.message) ? (
              <button className={`btn ${state.error.retryable && state.error.code !== 'guest_session_quota' ? 'btn-ghost' : 'btn-primary'} btn-sm`} onClick={() => settingsDialog.open()}>Use my own Gemini key</button>
            ) : null}
            <Link className="btn btn-ghost btn-sm" href="/reports">Open a saved report</Link>
            <button className="btn btn-quiet btn-sm" onClick={() => { reset(); setMint(null); router.replace('/investigate'); }}>New token</button>
          </div>
        </div>
      )}
      {state.status === 'cancelled' && (
        <div className="failure enter" role="status">
          <p style={{ margin: 0 }}>Investigation cancelled. Evidence already gathered stays visible below.</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={() => start(mint)}>Run again</button>
            <button className="btn btn-quiet btn-sm" onClick={() => { reset(); setMint(null); router.replace('/investigate'); }}>New token</button>
          </div>
        </div>
      )}
      {state.status === 'starting' && !state.token ? (
        <div className="starting enter" aria-live="polite">
          <div className="finder-avatars"><LensAvatar phase="planning" size={64} /><ProbeAvatar phase="planning" size={64} /></div>
          <p className="muted">Verifying the mint on Solana and locking the asset identity…</p>
          <p className="mono meta">{mint}</p>
        </div>
      ) : state.token ? (
        <Workspace s={state} onCancel={cancel} onRerun={() => start(mint)} />
      ) : null}
    </>
  );
}

function failTitle(code: string) {
  if (/quota|429/.test(code)) return 'Quota reached';
  if (code === 'not_mint' || code === 'not_found') return 'Not a token mint';
  if (code === 'invalid_mint') return 'Invalid address';
  if (code === 'no_shared_key') return 'Shared AI key not configured';
  if (code === 'providers_unreachable') return 'Data providers unreachable';
  return 'Investigation stopped';
}
