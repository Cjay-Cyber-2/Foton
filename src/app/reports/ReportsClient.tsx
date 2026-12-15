'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { listSaved, getSaved, deleteSaved, type SavedMeta } from '@/lib/saved';
import { useInvestigation } from '@/lib/useInvestigation';
import { Workspace } from '@/components/workspace/Workspace';
import { ASSESSMENT_COPY, type Report } from '@/shared/types';
import { shortAddr } from '@/shared/mint';
import { utc } from '@/lib/format';
import { InstallButton } from '@/components/ui/Pwa';

export function ReportsClient() {
  const params = useSearchParams();
  const router = useRouter();
  const [items, setItems] = useState<SavedMeta[]>([]);
  const { state, load } = useInvestigation();
  const id = params.get('id');

  useEffect(() => setItems(listSaved()), []);
  useEffect(() => {
    if (!id) return;
    const r = getSaved(id);
    if (r) load({ ...r, mode: r.mode } as Report);
  }, [id, load]);

  if (id && state.report) {
    return (
      <>
        <p className="meta" style={{ marginBottom: 12 }}><Link href="/reports">← Saved reports</Link> · Saved copy of a live run from {utc(state.report.createdAt)}. Nothing here was re-fetched.</p>
        <Workspace s={state} onCancel={() => {}} onRerun={() => router.push(`/investigate?mint=${state.report!.mint}&go=1`)} />
      </>
    );
  }

  return (
    <section style={{ paddingTop: 48 }}>
      <p className="eyebrow">On this device</p>
      <h1 className="h2">Saved reports</h1>
      <p className="lede">Reports you chose to save live only in this browser and open offline. They contain public evidence, never keys.</p>
      <div style={{ margin: '12px 0 28px' }}><InstallButton /></div>
      {items.length === 0 ? (
        <div className="panel" style={{ padding: 28 }}>
          <p style={{ margin: 0 }}>No saved reports yet. Run an investigation and choose “Save on this device”.</p>
          <Link className="btn btn-primary btn-sm" href="/investigate" style={{ marginTop: 16 }}>Investigate a token</Link>
        </div>
      ) : (
        <ul className="saved-list">
          {items.map((m) => (
            <li key={m.runId} className="saved">
              <Link href={`/reports?id=${m.runId}`} className="saved-link">
                <span className="saved-name">{m.name ?? 'Token'} <span className="muted">{m.symbol}</span></span>
                <span className="mono meta">{shortAddr(m.mint, 6)}</span>
                <span className={`band band-${m.assessment} sm`}>{ASSESSMENT_COPY[m.assessment].label}</span>
                <span className="meta">{utc(m.createdAt)}{m.state === 'partial' ? ' · partial' : ''}</span>
              </Link>
              <button className="btn btn-quiet btn-sm" onClick={() => { deleteSaved(m.runId); setItems(listSaved()); }} aria-label={`Delete saved report for ${m.name ?? m.mint}`}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
