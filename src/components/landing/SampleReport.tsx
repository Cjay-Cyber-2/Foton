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
    key: 'supported', title: 'Holds up', mark: '✓',
    items: [
      { text: 'People are trading it: volume was recorded over the last day.', ids: ['E-a3k9m'] },
      { text: 'No new tokens can be made.', ids: ['E-m4r8c'] },
    ],
  },
  {
    key: 'contested', title: 'Questioned', mark: '◐',
    items: [
      { text: 'Is trading spread out? Probe questioned it; Lens added a caveat.', ids: ['E-a3k9m', 'E-q7t2w'] },
    ],
  },
  {
    key: 'unknown', title: 'Couldn’t see', mark: '?',
    items: [
      { text: 'How many people hold it. The source didn’t say, so it shows as unknown, not zero.', ids: [] },
      { text: 'Who owns the biggest wallets. Exchanges, pools and teams can look alike.', ids: ['E-z2h6p'] },
    ],
  },
];

const CHECKS: { label: string; out: string; cls: 'clear' | 'flag' | 'unknown'; id: string }[] = [
  { label: 'No new tokens can be made', out: 'OK', cls: 'clear', id: 'E-m4r8c' },
  { label: 'Wallets can’t be frozen', out: 'OK', cls: 'clear', id: 'E-m4r8c' },
  { label: 'Top 10 wallets hold most of it', out: 'Warning', cls: 'flag', id: 'E-z2h6p' },
  { label: 'Size of the trading pool', out: 'Unknown', cls: 'unknown', id: '' },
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
          <h3 className="sr-band"><span className="band band-material-risks-observed">Some warning signs</span></h3>
          <p className="sr-blurb">1 of the 3 safety checks we could run raised a warning. Foton band: {BAND.label}.</p>
        </div>
        <dl className="sr-meta mono">
          <div><dt>Mode</dt><dd>Sample</dd></div>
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
        <p className="sr-k mono">Safety checks · the same rules every time</p>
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
        <span>Data: CoinGecko · Solana</span>
        <span>Research, not financial advice</span>
      </footer>
    </article>
  );
}
