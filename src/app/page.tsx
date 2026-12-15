import Link from 'next/link';
import { Nav } from '@/components/ui/Nav';
import { Footer } from '@/components/ui/Footer';
import { InstallButton } from '@/components/ui/Pwa';
import { BrandImage } from '@/components/brand/BrandImage';
import { LensObject, ProbeObject, ApertureObject } from '@/components/brand/Placeholders';
import { HeroFinder, RevealRoot, StartLink, ScrollScene } from '@/components/landing/Landing';
import { ConvergenceStage } from '@/components/landing/Hero';
import { CrossExamScene } from '@/components/landing/CrossExam';
import { SampleReport } from '@/components/landing/SampleReport';

/* Abilities name the real read-only tools each investigator can call (src/server/agents/tools.ts). */
const LENS = [
  { tool: 'market_snapshot', text: 'Price, 24-hour volume, and market cap or FDV where CoinGecko reports them.' },
  { tool: 'pool_profile', text: 'Where trading actually happens: the deepest pool, its reserve, its age and its activity.' },
  { tool: 'market_history', text: 'Up to 30 days of daily closes, to test whether the activity holds up over time.' },
];
const PROBE = [
  { tool: 'mint_state', text: 'Asks Solana directly whether anyone can still mint new supply or freeze accounts, and which token extensions are on.' },
  { tool: 'account_concentration', text: 'How much supply the largest token accounts hold, and how many distinct owners sit behind them.' },
  { tool: 'pool_profile', text: 'Whether liquidity is deep enough, and old enough, to matter.' },
];

type TrustRow = { k: string; v: string; link?: { href: string; label: string; ext: boolean } };
const TRUST: TrustRow[] = [
  { k: 'Data', v: 'Market, pool and price-history data from CoinGecko’s on-chain API. Mint, supply and largest-account data straight from Solana JSON-RPC.', link: { href: 'https://www.coingecko.com', label: 'Market data by CoinGecko', ext: true } },
  { k: 'Evidence', v: 'Every figure links to the tool call, source URL and fetch time that produced it. Models can cite a record; they can never write its value.' },
  { k: 'Unknowns', v: 'Missing data stays visibly missing, never zero, and every report lists what it couldn’t see.' },
  { k: 'Checks', v: 'Risk thresholds run in code, not in a model. The same evidence always gives the same result.' },
  { k: 'Access', v: 'No account, no wallet, nothing to sign. Foton only reads public data.' },
  { k: 'Your key', v: 'Optional. A personal Gemini key lives in this tab’s memory only. It is never stored or logged.' },
  { k: 'Limits', v: 'A run is a snapshot, and token accounts are not people. Research, not financial advice.', link: { href: '/methodology', label: 'Methodology and limits', ext: false } },
];

function Abilities({ items, tone }: { items: typeof LENS; tone: 'gold' | 'coral' }) {
  return (
    <ul className={`abilities abilities-${tone}`}>
      {items.map((a, i) => (
        <li key={a.tool} className={`ability reveal d${Math.min(i + 1, 3)}`}>
          <span className="ability-tool mono">{a.tool}</span>
          <span className="ability-text">{a.text}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <RevealRoot>
      <Nav />
      <main id="main" className="landing">
        {/* ---------- hero ---------- */}
        <section className="hero" aria-labelledby="hero-title">
          <div className="wrap hero-copy">
            <p className="eyebrow hero-eyebrow enter">Foton · AI research for Solana tokens</p>
            <h1 id="hero-title" className="display hero-title">
              <span className="hero-line enter">See what one</span>{' '}
              <span className="hero-line enter">perspective misses.</span>
            </h1>
            <p className="lede hero-lede enter">
              Two AI investigators research any Solana token from opposite angles, cross-examine each other,
              and hand you one report where every number links to its source.
            </p>
            <div className="hero-finder enter"><HeroFinder /></div>
            <p className="hero-note enter">
              <span>Live CoinGecko and Solana data</span><span aria-hidden="true">·</span>
              <span>No account or wallet</span><span aria-hidden="true">·</span>
              <span>Read-only research, not financial advice</span>
            </p>
          </div>
          <ConvergenceStage />
        </section>

        {/* ---------- 01 problem ---------- */}
        <section className="scene problem" aria-labelledby="problem-title">
          <div className="wrap">
            <p className="eyebrow reveal">01 · The problem</p>
            <h2 id="problem-title" className="h2 scene-title reveal d1">One number.<br /><span className="dim">Two honest readings.</span></h2>
            <div className="fork reveal d2">
              <blockquote className="fork-read fork-a">
                <p className="fork-who mono t-gold">Reading A</p>
                <p className="fork-q">“Volume is high, so people are using it.”</p>
              </blockquote>
              <div className="fork-src">
                <span className="fork-chip mono"><span className="fork-id">E-a3k9m</span><span>Volume, 24h</span></span>
                <span className="fork-same mono">same evidence</span>
              </div>
              <blockquote className="fork-read fork-b">
                <p className="fork-who mono t-coral">Reading B</p>
                <p className="fork-q">“Volume is high, but one pool and a few wallets carry it.”</p>
              </blockquote>
            </div>
            <div className="problem-foot reveal">
              <p className="lede">
                A single assistant tends to pick one reading and sound certain. Foton gives each reading its own
                investigator, makes them argue in the open, and keeps the source on the table.
              </p>
              <p className="meta">Illustrative readings and placeholder evidence ID. No market figures shown.</p>
            </div>
          </div>
        </section>

        {/* ---------- 02 Lens ---------- */}
        <section className="scene meet meet-lens" id="investigators" aria-labelledby="lens-title">
          <ScrollScene className="wrap meet-grid" rest={0.5}>
            <div className="meet-obj">
              <BrandImage slot="lens-object" placeholder={<LensObject phase="evaluating" />} />
            </div>
            <div className="meet-copy">
              <p className="eyebrow reveal">02 · The advocate</p>
              <h2 id="lens-title" className="meet-name t-gold reveal d1">Lens</h2>
              <p className="meet-role reveal d2">Builds the strongest case the evidence will honestly carry.</p>
              <Abilities items={LENS} tone="gold" />
            </div>
          </ScrollScene>
        </section>

        {/* ---------- 03 Probe ---------- */}
        <section className="scene meet meet-probe" aria-labelledby="probe-title">
          <ScrollScene className="wrap meet-grid" rest={0.5}>
            <div className="meet-obj">
              <BrandImage slot="probe-object" placeholder={<ProbeObject phase="fetching" />} />
            </div>
            <div className="meet-copy">
              <p className="eyebrow reveal">03 · The skeptic</p>
              <h2 id="probe-title" className="meet-name t-coral reveal d1">Probe</h2>
              <p className="meet-role reveal d2">Looks for what could break, without assuming bad intent.</p>
              <Abilities items={PROBE} tone="coral" />
            </div>
          </ScrollScene>
        </section>

        {/* ---------- rules interlude ---------- */}
        <section className="scene rules" aria-labelledby="rules-title">
          <div className="wrap rules-grid">
            <h2 id="rules-title" className="h2 reveal">Opposite angles.<br /><span className="dim">The same rules.</span></h2>
            <ol className="rules-list">
              <li className="reveal d1"><span className="rules-n mono">i</span>Every claim must cite evidence the investigator fetched itself.</li>
              <li className="reveal d2"><span className="rules-n mono">ii</span>They work in parallel, and neither sees the other’s findings until cross-examination.</li>
              <li className="reveal d3"><span className="rules-n mono">iii</span>Lens isn’t the optimist and Probe isn’t the cynic. Both must cite, and both can be wrong.</li>
            </ol>
          </div>
        </section>

        {/* ---------- 04 cross-examination ---------- */}
        <section className="scene-x" aria-label="Cross-examination">
          <CrossExamScene />
        </section>

        {/* ---------- 05 report ---------- */}
        <section className="scene report-scene" aria-labelledby="report-scene-title">
          <div className="wrap">
            <p className="eyebrow reveal">05 · The report</p>
            <h2 id="report-scene-title" className="h2 scene-title reveal d1">One report.<br /><span className="dim">Every number traceable.</span></h2>
            <p className="lede report-lede reveal d2">
              Aperture, a neutral stage rather than a third opinion, re-fetches the price, runs fixed checks in code
              and sorts every finding into supported, contested and unknown. It cannot add a number that isn’t in
              the evidence ledger.
            </p>
            <ScrollScene mode="center" className="sr-stage">
              <SampleReport />
            </ScrollScene>
          </div>
        </section>

        {/* ---------- 06 trust ---------- */}
        <section className="scene trust-scene" aria-labelledby="trust-title">
          <div className="trust-atmo"><BrandImage slot="atmosphere" fit="fill" /></div>
          <div className="wrap trust-grid">
            <div>
              <p className="eyebrow reveal">06 · Why trust it</p>
              <h2 id="trust-title" className="h2 scene-title reveal d1">Built to be checked,<br /><span className="dim">not believed.</span></h2>
            </div>
            <dl className="trust-list">
              {TRUST.map((t) => (
                <div key={t.k} className="trust-row reveal">
                  <dt className="mono">{t.k}</dt>
                  <dd>
                    {t.v}
                    {t.link && (
                      <>
                        {' '}
                        {t.link.ext
                          ? <a className="text-link" href={t.link.href} target="_blank" rel="noopener noreferrer">{t.link.label} ↗</a>
                          : <Link className="text-link" href={t.link.href}>{t.link.label}</Link>}
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ---------- final ---------- */}
        <section className="scene final" aria-labelledby="final-title">
          <div className="wrap final-inner">
            <div className="final-obj reveal">
              <BrandImage slot="aperture-core" placeholder={<ApertureObject phase="complete" />} />
            </div>
            <h2 id="final-title" className="display final-title reveal d1">Two perspectives.<br /><span className="dim">Evidence at the center.</span></h2>
            <div className="final-cta reveal d2">
              <StartLink className="btn btn-primary" />
              <Link className="btn btn-ghost" href="/methodology">Read the methodology</Link>
            </div>
            <div className="final-install reveal d3"><InstallButton /></div>
          </div>
        </section>
      </main>
      <Footer />
    </RevealRoot>
  );
}
