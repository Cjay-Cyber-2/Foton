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
  { tool: 'market_snapshot', label: 'Price and trading', text: 'What it costs and how much changed hands today.' },
  { tool: 'pool_profile', label: 'Where it trades', text: 'How much money sits in its main trading pool, and how long that pool has existed.' },
  { tool: 'market_history', label: 'The last 30 days', text: 'Whether the activity holds up over time or was a one-day spike.' },
];
const PROBE = [
  { tool: 'mint_state', label: 'Hidden powers', text: 'Can anyone still create more tokens or freeze people’s wallets? Asked straight from Solana.' },
  { tool: 'account_concentration', label: 'Who holds it', text: 'How much the 10 biggest wallets own.' },
  { tool: 'pool_profile', label: 'Easy to sell?', text: 'Whether there is enough money in the pool to sell without the price collapsing.' },
];

type TrustRow = { k: string; v: string; link?: { href: string; label: string; ext: boolean } };
const TRUST: TrustRow[] = [
  { k: 'Data', v: 'Prices and trading data from CoinGecko. Token rules and wallet data straight from the Solana blockchain.', link: { href: 'https://www.coingecko.com', label: 'Market data by CoinGecko', ext: true } },
  { k: 'Sources', v: 'Tap any number to see where it came from and when. The AI can point to a number, never make one up.' },
  { k: 'Gaps', v: 'If something can’t be checked, the report says so. It never fills the gap with a guess.' },
  { k: 'Checks', v: 'The safety checks follow fixed rules, so the same data always gives the same verdict.' },
  { k: 'Access', v: 'No account, no wallet, nothing to sign. Foton only reads public data.' },
  { k: 'Your key', v: 'Bring your own key if you like. An AI model is already connected, so you can start right away. A key you add stays in this tab only and is never saved.' },
  { k: 'Limits', v: 'A report is a snapshot of one moment. It is research, not financial advice.', link: { href: '/methodology', label: 'Methodology and limits', ext: false } },
];

function Abilities({ items, tone }: { items: typeof LENS; tone: 'gold' | 'coral' }) {
  return (
    <ul className={`abilities abilities-${tone}`}>
      {items.map((a, i) => (
        <li key={a.tool} className={`ability reveal d${Math.min(i + 1, 3)}`}>
          <span className="ability-tool">{a.label}</span>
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
            <p className="eyebrow hero-eyebrow enter">Foton · Research any Solana token</p>
            <h1 id="hero-title" className="display hero-title">
              <span className="hero-line enter">Check a token</span>{' '}
              <span className="hero-line enter">from both sides.</span>
            </h1>
            <p className="lede hero-lede enter">
              Paste a Solana token. One AI looks for what’s good, another looks for what could go wrong.
              You get one clear verdict, and every number shows where it came from.
            </p>
            <div className="hero-finder enter"><HeroFinder /></div>
            <p className="hero-note enter">
              <span>Live data from CoinGecko and Solana</span><span aria-hidden="true">·</span>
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
              <p className="meet-role reveal d2">Looks for what’s genuinely good about the token.</p>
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
              <p className="meet-role reveal d2">Looks for what could go wrong.</p>
              <Abilities items={PROBE} tone="coral" />
            </div>
          </ScrollScene>
        </section>

        {/* ---------- rules interlude ---------- */}
        <section className="scene rules" aria-labelledby="rules-title">
          <div className="wrap rules-grid">
            <h2 id="rules-title" className="h2 reveal">Opposite sides.<br /><span className="dim">The same rules.</span></h2>
            <ol className="rules-list">
              <li className="reveal d1"><span className="rules-n mono">i</span>Every point must show the data behind it.</li>
              <li className="reveal d2"><span className="rules-n mono">ii</span>They work separately, so neither copies the other.</li>
              <li className="reveal d3"><span className="rules-n mono">iii</span>Then they question each other, and both can be proven wrong.</li>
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
            <h2 id="report-scene-title" className="h2 scene-title reveal d1">One clear verdict.<br /><span className="dim">Every number sourced.</span></h2>
            <p className="lede report-lede reveal d2">
              A neutral final step double-checks the price, runs the same safety checks every time and writes the
              verdict in plain words. It can’t add a number that wasn’t collected.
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
