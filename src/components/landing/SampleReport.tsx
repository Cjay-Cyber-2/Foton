import { ApertureMark } from '@/components/agents/Avatars';
import { ASSESSMENT_COPY, METHODOLOGY_VERSION } from '@/shared/types';

/*
 * An illustrative report fragment in the exact shape of a real Foton report.
 * No token, no market figures. Evidence IDs and times show the format only,
 * and the document says so in its own header.
 */
const BAND = ASSESSMENT_COPY['material-risks-observed'];

type Col = { key: string; title: string; mark: string; items: { text: string; ids: string[] }[] };
const COLS: Col[] = [
  {
    key: 'supported', title: 'Supported', mark: '✓',
    items: [
      { text: 'Trading activity is real: volume was recorded across the last 24 hours.', ids: ['E-a3k9m'] },
      { text: 'Mint authority is revoked. No one can create new supply.', ids: ['E-m4r8c'] },
    ],
  },
  {
    key: 'contested', title: 'Contested', mark: '◐',
    items: [
      { text: 'Activity is broad-based. Probe challenged it; Lens qualified the claim.', ids: ['E-a3k9m', 'E-q7t2w'] },
    ],
  },
  {
    key: 'unknown', title: 'Unknown', mark: '?',
    items: [
      { text: 'Holder count was not reported by the source. Shown as unknown, never zero.', ids: [] },
      { text: 'Who owns the largest token accounts: pools, exchanges and teams can’t always be told apart.', ids: ['E-z2h6p'] },
    ],
  },
];

const CHECKS: { label: string; out: string; cls: 'clear' | 'flag' | 'unknown'; id: string }[] = [
  { label: 'Mint authority', out: 'Not flagged', cls: 'clear', id: 'E-m4r8c' },
  { label: 'Freeze authority', out: 'Not flagged', cls: 'clear', id: 'E-m4r8c' },
  { label: 'Concentration', out: 'Flagged', cls: 'flag', id: 'E-z2h6p' },
  { label: 'Liquidity', out: 'Unknown', cls: 'unknown', id: '' },
];

export function SampleReport() {
  return (
    <article className="paper sr" aria-label="Illustrative sample report">
      <header className="sr-top">
        <div className="sr-brand"><ApertureMark phase="complete" size={28} /><span>Foton report</span></div>
        <p className="sr-flag mono">Illustrative sample · placeholder token, IDs and times · no market figures</p>
      </header>

      <div className="sr-head">
        <div>
          <p className="sr-k mono">Example token · mint ····</p>
          <h3 className="sr-band"><span className="band band-material-risks-observed">{BAND.label}</span></h3>
          <p className="sr-blurb">{BAND.blurb}</p>
        </div>
        <dl className="sr-meta mono">
          <div><dt>Mode</dt><dd>Live run</dd></div>
          <div><dt>Fetched</dt><dd>YYYY-MM-DD hh:mm:ss UTC</dd></div>
          <div><dt>Method</dt><dd>{METHODOLOGY_VERSION}</dd></div>
        </dl>
      </div>

      <div className="sr-cols">
        {COLS.map((c) => (
          <section key={c.key} className={`sr-col sr-${c.key}`} aria-label={c.title}>
            <h4 className="sr-col-h"><span className="sr-mark" aria-hidden="true">{c.mark}</span>{c.title}</h4>
            <ul>
              {c.items.map((it, i) => (
                <li key={i}>
                  <p>{it.text}</p>
                  {it.ids.length > 0 && <p className="sr-ids mono">{it.ids.join(' · ')}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="sr-checks">
        <p className="sr-k mono">Documented checks · computed in code, not by a model</p>
        <ul>
          {CHECKS.map((c) => (
            <li key={c.label} className={`sr-check sr-check-${c.cls}`}>
              <span>{c.label}</span>
              <span className="sr-out mono">{c.out}</span>
              <span className="sr-ids mono">{c.id || '—'}</span>
            </li>
          ))}
        </ul>
      </div>

      <footer className="sr-foot mono">
        <span>Sources: CoinGecko on-chain API · Solana JSON-RPC</span>
        <span>Research, not financial advice</span>
      </footer>
    </article>
  );
}
