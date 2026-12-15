'use client';
import { useEffect, useRef } from 'react';
import type { Evidence } from '@/shared/types';
import { fmtValue, providerLabel, utc, timeAgo } from '@/lib/format';

function Sparkline({ series }: { series: Array<[number, number]> }) {
  const w = 280, h = 64, p = 4;
  const xs = series.map((d) => d[0]);
  const ys = series.map((d) => d[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = (x: number) => p + ((x - x0) / (x1 - x0 || 1)) * (w - p * 2);
  const sy = (y: number) => h - p - ((y - y0) / (y1 - y0 || 1)) * (h - p * 2);
  const d = series.map((pt, i) => `${i ? 'L' : 'M'}${sx(pt[0]).toFixed(1)} ${sy(pt[1]).toFixed(1)}`).join('');
  const last = series[series.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} role="img" aria-label={`Daily closes for ${series.length} days`} className="spark">
      <path d={d} fill="none" stroke="var(--gold)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="spark-line" />
      <circle cx={sx(last[0])} cy={sy(last[1])} r={3.5} fill="var(--fg)" />
    </svg>
  );
}

export function EvidenceChip({ e, onOpen, tone }: { e: Evidence; onOpen: (id: string) => void; tone?: 'gold' | 'coral' | 'rose' }) {
  return (
    <button className={`ev-chip ${tone ?? ''} ${e.status !== 'available' ? 'na' : ''}`} onClick={() => onOpen(e.id)} title={`${e.label}: ${fmtValue(e)}`} aria-label={`Evidence ${e.id}: ${e.label} ${fmtValue(e)}. Open source details.`}>
      <span className="ev-id mono">{e.id}</span>
      <span className="ev-label">{e.label}</span>
      <span className="ev-val mono num">{fmtValue(e)}</span>
    </button>
  );
}

export function EvidenceDrawer({ e, all, onClose, onOpen }: { e: Evidence | null; all: Record<string, Evidence>; onClose: () => void; onOpen: (id: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (e && !d.open) d.showModal();
    if (!e && d.open) d.close();
  }, [e]);
  return (
    <dialog ref={ref} className="drawer" onClose={onClose} aria-labelledby="ev-title">
      {e && (
        <div className="drawer-inner">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'start' }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>Evidence <span className="mono">{e.id}</span> · {providerLabel(e)}</p>
              <h2 id="ev-title" className="h3" style={{ marginTop: 8 }}>{e.label}</h2>
            </div>
            <button className="btn btn-quiet btn-sm" onClick={onClose} autoFocus>Close</button>
          </div>
          <div className={`drawer-value mono num ${e.status !== 'available' ? 'na' : ''}`}>{fmtValue(e)}</div>
          {e.status !== 'available' && <p className="chip chip-warn" style={{ width: 'fit-content' }}>⚠ {e.status === 'stale' ? 'Stale' : 'Unavailable: unknown, not zero'}</p>}
          {e.series && e.series.length > 1 && <Sparkline series={e.series} />}
          <dl className="kv">
            <dt>Source</dt><dd><a href={e.sourceUrl} target="_blank" rel="noopener noreferrer">{new URL(e.sourceUrl).host}{new URL(e.sourceUrl).pathname.length > 40 ? new URL(e.sourceUrl).pathname.slice(0, 40) + '…' : new URL(e.sourceUrl).pathname} ↗</a></dd>
            <dt>Endpoint</dt><dd className="mono small">{e.endpointLabel}</dd>
            <dt>Fetched</dt><dd className="mono small">{utc(e.fetchedAt)} <span className="meta">({timeAgo(e.fetchedAt)})</span></dd>
            {e.observedAt && (<><dt>Observed</dt><dd className="mono small">{utc(e.observedAt)}</dd></>)}
            {e.slot !== undefined && (<><dt>Slot</dt><dd className="mono small">{e.slot.toLocaleString('en-US')} · {e.commitment}</dd></>)}
            {e.window && (<><dt>Window</dt><dd>{e.window}</dd></>)}
            <dt>Coverage</dt><dd>{e.coverage}</dd>
            {e.formula && (<><dt>Formula</dt><dd className="mono small">{e.formula}</dd></>)}
            {e.derivedFrom?.length ? (<><dt>Derived from</dt><dd>{e.derivedFrom.map((id) => all[id] ? <button key={id} className="link-btn mono" onClick={() => onOpen(id)}>{id}</button> : <span key={id} className="mono">{id}</span>)}</dd></>) : null}
          </dl>
          {e.caveats.length > 0 && (
            <div>
              <p className="eyebrow">What this cannot tell you</p>
              <ul className="caveats">{e.caveats.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </div>
          )}
          <p className="meta" style={{ margin: 0 }}>Values are shown exactly as recorded in Foton’s evidence ledger. Models can cite this record but never write its value.</p>
        </div>
      )}
    </dialog>
  );
}
