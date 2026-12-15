'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { listSaved, getSaved, deleteSaved, type SavedMeta } from '@/lib/saved';
import { useInvestigation } from '@/lib/useInvestigation';
import { Workspace } from '@/components/workspace/Workspace';
import { type Report } from '@/shared/types';
import { VERDICT } from '@/components/workspace/plain';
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
        <p className="meta" style={{ margin: '28px 0 0' }}><Link href="/reports">← Saved reports</Link> · Saved copy of a live run from {utc(state.report.createdAt)}. Nothing here was re-fetched.</p>
        <Workspace s={state} onCancel={() => {}} onRerun={() => router.push(`/investigate?mint=${state.report!.mint}&go=1`)} />
      </>
    );
  }

  return (
    <section>
      <header className="page-head">
        <p className="eyebrow" style={{ margin: 0 }}>On this device</p>
        <h1 className="h2">Saved reports</h1>
        <p className="lede">Reports you chose to save live only in this browser and open offline. They contain public evidence, never keys.</p>
        <div style={{ marginTop: 20 }}><InstallButton /></div>
      </header>
      {items.length === 0 ? (
        <div className="empty-state">
          <p>No saved reports yet. Run an investigation, then choose “Save on this device” on its report.</p>
          <Link className="btn btn-primary" href="/investigate">Start an investigation <span className="arr" aria-hidden="true">→</span></Link>
        </div>
      ) : (
        <ul className="saved-list">
          {items.map((m) => (
            <li key={m.runId} className="saved">
              <Link href={`/reports?id=${m.runId}`} className="saved-link">
                <span className="saved-name">{m.name ?? 'Token'} {m.symbol && m.symbol.toLowerCase() !== (m.name ?? '').toLowerCase() && <span className="muted">{m.symbol}</span>}</span>
                <span className="mono meta">{shortAddr(m.mint, 6)}</span>
                <span className={`band band-${m.assessment} sm`}>{VERDICT[m.assessment].headline}</span>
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
