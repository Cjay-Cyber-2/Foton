'use client';
import { useMemo, useState } from 'react';
import type { Check, Dispute, Evidence, Finding, Report, Role } from '@/shared/types';
import { ASSESSMENT_COPY } from '@/shared/types';
import { LensAvatar, ProbeAvatar, ApertureMark, phaseWord } from '@/components/agents/Avatars';
import { EvidenceChip, EvidenceDrawer } from './Evidence';
import type { RunState } from '@/lib/useInvestigation';
import { shortAddr } from '@/shared/mint';
import { utc } from '@/lib/format';
import { saveReport } from '@/lib/saved';
import { reportToMarkdown } from '@/lib/exporters';

const ROLE = {
  advocate: { name: 'Lens', title: 'The Advocate', tone: 'gold' as const, brief: 'Builds the strongest case the market evidence honestly supports.' },
  skeptic: { name: 'Probe', title: 'The Skeptic', tone: 'coral' as const, brief: 'Looks for fragility in supply, authority and liquidity.' },
};

function FindingCard({ f, ev, onOpen, challenged }: { f: Finding; ev: Record<string, Evidence>; onOpen: (id: string) => void; challenged?: boolean }) {
  const tone = ROLE[f.role].tone;
  return (
    <article className={`finding enter ${tone}`} aria-labelledby={`${f.id}-t`}>
      <header className="finding-head">
        <span className={`dir dir-${f.direction}`}>{f.direction === 'support' ? 'Supporting' : f.direction === 'risk' ? 'Risk' : 'Context'}</span>
        <span className={`conf conf-${f.confidence}`}>{f.confidence === 'supported' ? '✓ Supported' : f.confidence === 'limited' ? '◐ Limited' : '⚠ Unverified'}</span>
        {challenged && <span className="chip chip-warn" style={{ height: 22 }}>Challenged</span>}
      </header>
      <h4 id={`${f.id}-t`} className="finding-title">{f.title}</h4>
      <p className="finding-obs">{f.observation}</p>
      {f.interpretation && <p className="finding-int">{f.interpretation}</p>}
      <div className="ev-row">{f.evidenceIds.map((id) => (ev[id] ? <EvidenceChip key={id} e={ev[id]} onOpen={onOpen} tone={tone} /> : null))}</div>
      {(f.limitations.length > 0 || f.validation.length > 0) && (
        <details className="limits">
          <summary>Limits{f.validation.length ? ' and validation notes' : ''}</summary>
          <ul>
            {f.limitations.map((l, i) => <li key={`l${i}`}>{l}</li>)}
            {f.validation.map((l, i) => <li key={`v${i}`} className="val">Validator: {l}</li>)}
          </ul>
        </details>
      )}
    </article>
  );
}

function AgentColumn({ role, s, onOpen }: { role: Role; s: RunState; onOpen: (id: string) => void }) {
  const r = ROLE[role];
  const [showAll, setShowAll] = useState(false);
  const p = s.phase[role];
  const evIds = s.byRole[role];
  const challengedIds = new Set(s.disputes.filter((d) => d.resolution !== 'agreement').map((d) => d.claimId));
  const working = ['planning', 'fetching', 'evaluating', 'challenging', 'revising'].includes(p.phase);
  return (
    <section className={`agent-col ${r.tone}`} aria-labelledby={`${role}-name`} data-working={working ? '' : undefined}>
      <header className="agent-head">
        {role === 'advocate' ? <LensAvatar phase={p.phase} size={88} evidenceCount={evIds.length} /> : <ProbeAvatar phase={p.phase} size={88} evidenceCount={evIds.length} />}
        <div style={{ minWidth: 0 }}>
          <p className="eyebrow" style={{ margin: 0 }}>{r.title}</p>
          <h3 id={`${role}-name`} className="agent-name">{r.name}</h3>
          <p className="agent-status" aria-live="polite">
            <span className={`pulse ${working ? 'on' : ''}`} aria-hidden="true" />
            <span><span className="sr-only">{r.name} is {phaseWord(p.phase)}: </span>{p.action}</span>
          </p>
        </div>
      </header>
      <ol className="activity" aria-label={`${r.name} activity`}>
        {s.activity[role].filter((a) => a.kind !== 'phase').slice(-5).map((a) => (
          <li key={a.id} className={`act enter act-${a.kind}`}>
            <span className="mono act-tool">{a.tool}</span>
            <span className="act-text">{a.text}</span>
          </li>
        ))}
      </ol>
      {evIds.length > 0 && (
        <div className="ev-cloud" aria-label={`${evIds.length} evidence records`}>
          {(showAll ? evIds : evIds.slice(0, 8)).map((id) => (s.evidence[id] ? <EvidenceChip key={id} e={s.evidence[id]} onOpen={onOpen} tone={r.tone} /> : null))}
          {evIds.length > 8 && (
            <button type="button" className="ev-more" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
              {showAll ? 'Show fewer' : `Show all ${evIds.length} records`}
            </button>
          )}
        </div>
      )}
      <div className="findings">
        {s.findings[role].map((f) => <FindingCard key={f.id} f={f} ev={s.evidence} onOpen={onOpen} challenged={challengedIds.has(f.id)} />)}
      </div>
    </section>
  );
}

function CrossExam({ d, s, onOpen }: { d: Dispute; s: RunState; onOpen: (id: string) => void }) {
  const target = [...s.findings.advocate, ...s.findings.skeptic].find((f) => f.id === d.claimId);
  const resLabel = { supported: 'Claim stands', contested: 'Claim needs the caveat', unresolved: 'Unresolved by the evidence', agreement: 'Agreement' }[d.resolution];
  return (
    <article className="xexam enter" aria-label="Cross-examination">
      {d.resolution === 'agreement' ? (
        <div className="x-agree">
          <ProbeAvatar phase="complete" size={40} />
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>Cross-examination · Agreement</p>
            <p style={{ margin: '6px 0 0' }}>{d.challenge || d.explanation}</p>
          </div>
        </div>
      ) : (
        <div className="x-grid">
          <div className="x-claim gold">
            <p className="eyebrow">Lens claimed</p>
            <p className="x-title">{target?.title ?? 'Finding'}</p>
            <p className="muted">{target?.observation}</p>
          </div>
          <div className="x-arrow" aria-hidden="true"><span /></div>
          <div className="x-challenge coral">
            <p className="eyebrow">Probe challenged · {d.issue}</p>
            <p>{d.challenge}</p>
            {d.response ? (
              <div className="x-response">
                <p className="eyebrow">Lens {d.responseStance === 'maintain' ? 'maintained' : d.responseStance === 'concede' ? 'conceded' : 'qualified'}</p>
                <p>{d.response}</p>
              </div>
            ) : d.explanation === 'Awaiting response.' ? (
              <p className="meta">Waiting for Lens to respond…</p>
            ) : null}
          </div>
        </div>
      )}
      <footer className="x-foot">
        <span className={`res res-${d.resolution}`}>{resLabel}</span>
        <span className="muted">{d.explanation}</span>
        <span className="ev-row" style={{ marginLeft: 'auto' }}>{d.evidenceIds.map((id) => (s.evidence[id] ? <EvidenceChip key={id} e={s.evidence[id]} onOpen={onOpen} tone="rose" /> : null))}</span>
      </footer>
    </article>
  );
}

function CheckRow({ c, ev, onOpen }: { c: Check; ev: Record<string, Evidence>; onOpen: (id: string) => void }) {
  return (
    <li className={`check check-${c.outcome}`}>
      <span className="check-icon" aria-hidden="true">{c.outcome === 'flag' ? '!' : c.outcome === 'clear' ? '✓' : '?'}</span>
      <div style={{ minWidth: 0 }}>
        <p className="check-label">{c.label} <span className="sr-only">{c.outcome}</span><span className={`check-out`}>{c.outcome === 'flag' ? 'Flagged' : c.outcome === 'clear' ? 'Not flagged' : 'Unknown'}</span></p>
        <p className="meta" style={{ margin: 0 }}>{c.detail}</p>
      </div>
      <span className="ev-row">{c.evidenceIds.map((id) => (ev[id] ? <button key={id} className="link-btn mono" onClick={() => onOpen(id)}>{id}</button> : null))}</span>
    </li>
  );
}

export function ReportView({ r, ev, onOpen, saved, onSave }: { r: Report; ev: Record<string, Evidence>; onOpen: (id: string) => void; saved?: boolean; onSave?: () => void }) {
  const a = ASSESSMENT_COPY[r.assessment];
  const download = (name: string, body: string, type: string) => {
    const url = URL.createObjectURL(new Blob([body], { type }));
    const el = document.createElement('a');
    el.href = url;
    el.download = name;
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const base = `foton-${(r.token.symbol ?? 'token').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'token'}-${r.createdAt.slice(0, 10)}`;
  return (
    <section className="report paper enter" aria-labelledby="report-title" id="report">
      <div className="report-head">
        <ApertureMark phase={r.state === 'complete' ? 'complete' : 'partial'} size={72} />
        <div style={{ minWidth: 0 }}>
          <p className="eyebrow" style={{ margin: 0 }}>
            {r.mode === 'recorded' ? 'Recorded report' : 'Live report'} · {utc(r.createdAt)} · {r.state === 'complete' ? 'Complete' : 'Partial'}
          </p>
          <h2 id="report-title" className="h2" style={{ marginTop: 8 }}>
            <span className={`band band-${r.assessment}`}>{a.label}</span>
          </h2>
          <p className="muted" style={{ margin: '10px 0 0', maxWidth: '62ch' }}>{a.blurb}</p>
        </div>
      </div>
      {r.state === 'partial' && (
        <div className="partial-note" role="note">
          <strong>Partial report.</strong> {r.partialReasons.join(' · ')}
        </div>
      )}
      <div className="report-body">
        <div>
          <p className="eyebrow">Reconciliation {r.synthesisBy === 'deterministic' ? '(written by documented rules)' : '(neutral synthesis)'}</p>
          <p className="summary">{r.summary}</p>
          {r.summaryEvidenceIds.length > 0 && <div className="ev-row">{r.summaryEvidenceIds.slice(0, 8).map((id) => (ev[id] ? <EvidenceChip key={id} e={ev[id]} onOpen={onOpen} tone="rose" /> : null))}</div>}
        </div>
        <div>
          <p className="eyebrow">Documented checks</p>
          <ul className="checks">{r.checks.map((c) => <CheckRow key={c.id} c={c} ev={ev} onOpen={onOpen} />)}</ul>
        </div>
      </div>
      {r.unknowns.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <p className="eyebrow">Unknown or unavailable</p>
          <ul className="unknowns">{r.unknowns.map((u, i) => <li key={i}>{u}</li>)}</ul>
        </div>
      )}
      <div className="report-actions">
        {onSave && <button className="btn btn-ghost btn-sm" onClick={onSave} disabled={saved}>{saved ? 'Saved on this device' : 'Save on this device'}</button>}
        <button className="btn btn-ghost btn-sm" onClick={() => download(`${base}.md`, reportToMarkdown(r), 'text/markdown')}>Export Markdown</button>
        <button className="btn btn-ghost btn-sm" onClick={() => download(`${base}.json`, JSON.stringify(r, null, 2), 'application/json')}>Export JSON</button>
        <span className="meta" style={{ marginLeft: 'auto' }}>
          {r.evidence.length} evidence records · {r.modelCalls} model calls{Object.values(r.modelsUsed).length ? ` (${[...new Set(Object.values(r.modelsUsed))].join(', ')})` : ''} · {(r.elapsedMs / 1000).toFixed(1)}s · {r.coingeckoSource === 'coingecko-api' ? 'CoinGecko API' : 'CoinGecko GeckoTerminal API'} · {r.methodologyVersion}
        </span>
      </div>
      <p className="meta" style={{ marginTop: 16 }}>Research, not financial advice. A risk band is not a guarantee of safety or a recommendation to buy, sell or hold. Token accounts are not people.</p>
    </section>
  );
}

export function Workspace({ s, onCancel, onRerun }: { s: RunState; onCancel: () => void; onRerun: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const running = s.status === 'running' || s.status === 'starting';
  const t = s.token;
  const elapsed = useMemo(() => (s.startedAt ? s.startedAt : 0), [s.startedAt]);
  void elapsed;
  return (
    <div className="ws">
      <div className="identity enter">
        <div className="id-main">
          {t?.imageUrl ? <img src={t.imageUrl} alt="" width={40} height={40} className="tok-img" /> : <span className="tok-img ph" aria-hidden="true">{(t?.symbol ?? '?').slice(0, 1)}</span>}
          <div style={{ minWidth: 0 }}>
            <h1 className="id-name">{t?.name ?? (running ? 'Resolving token…' : 'Token')} {t?.symbol && t.symbol.toLowerCase() !== (t.name ?? '').toLowerCase() && <span className="muted">{t.symbol}</span>}</h1>
            <p className="id-meta">
              {t && <button className="mono addr" onClick={() => navigator.clipboard?.writeText(t.mint)} title="Copy mint address">{shortAddr(t.mint, 6)} ⧉</button>}
              <span>Solana{t?.tokenProgram ? ` · ${t.tokenProgram}` : ''}</span>
            </p>
          </div>
        </div>
        <div className="id-side">
          {running && <span className="chip chip-live"><span className="dot" />Live · {s.keyMode === 'byok' ? 'your key' : 'shared key'}</span>}
          {s.status === 'done' && s.report && <span className={`chip ${s.report.mode === 'recorded' ? 'chip-warn' : 'chip-info'}`}>{s.report.mode === 'recorded' ? 'Recorded' : 'Live'} · {utc(s.report.createdAt)}</span>}
          {running ? <button className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button> : <button className="btn btn-ghost btn-sm" onClick={onRerun}>Run again</button>}
        </div>
      </div>

      <p className="meta stage-note">
        Both investigators work in parallel and independently: neither sees the other’s findings until cross-examination.
      </p>

      <div className="agents">
        <AgentColumn role="advocate" s={s} onOpen={setOpen} />
        <div className="agents-divider" aria-hidden="true" />
        <AgentColumn role="skeptic" s={s} onOpen={setOpen} />
      </div>

      {(s.disputes.length > 0 || s.phase.skeptic.phase === 'challenging') && (
        <section className="xsec" aria-labelledby="x-title">
          <div className="sec-head">
            <h2 id="x-title" className="h3">Cross-examination</h2>
            <span className="meta">One bounded round. Agreement is recorded as agreement.</span>
          </div>
          {s.disputes.length === 0 && <div className="xexam pending">Probe is choosing which of Lens’s findings to test…</div>}
          {s.disputes.map((d) => <CrossExam key={d.id} d={d} s={s} onOpen={setOpen} />)}
        </section>
      )}

      {s.arbiter.phase !== 'idle' && !s.report && (
        <section className="converge enter" aria-live="polite">
          <ApertureMark phase={s.arbiter.phase} size={96} />
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>Neutral reconciliation</p>
            <p style={{ margin: '6px 0 0', fontSize: 18 }}>{s.arbiter.action}</p>
            {s.checks.length > 0 && <p className="meta" style={{ margin: '6px 0 0' }}>{s.checks.length} documented checks computed in code</p>}
          </div>
        </section>
      )}

      {s.report && (
        <ReportView
          r={s.report}
          ev={s.evidence}
          onOpen={setOpen}
          saved={saved}
          onSave={s.report.mode === 'live' ? () => { saveReport(s.report!); setSaved(true); } : undefined}
        />
      )}

      {s.notes.length > 0 && (
        <p className="meta" style={{ marginTop: 16 }}>Validator: {s.notes.join(' · ')}</p>
      )}

      <EvidenceDrawer e={open ? s.evidence[open] ?? null : null} all={s.evidence} onClose={() => setOpen(null)} onOpen={setOpen} />
    </div>
  );
}
