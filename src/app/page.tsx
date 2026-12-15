import Link from 'next/link';
import { Nav } from '@/components/ui/Nav';
import { Footer } from '@/components/ui/Footer';
import { InstallButton } from '@/components/ui/Pwa';
import { LensAvatar, ProbeAvatar, ApertureMark } from '@/components/agents/Avatars';
import { HeroStage, HeroFinder, CrossExamDemo, RevealRoot, StartLink } from '@/components/landing/Landing';

const LENS_TOOLS = ['Market snapshot', 'Pool profile', 'Price history'];
const PROBE_TOOLS = ['Mint and freeze authority', 'Holder concentration', 'Pool profile', 'Market snapshot'];

export default function Home() {
  return (
    <RevealRoot>
      <Nav />
      <main id="main">
        {/* ---------- hero ---------- */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <p className="eyebrow enter">Adversarial research for Solana tokens</p>
              <h1 className="display enter" style={{ animationDelay: '.06s' }}>
                See what one <span className="hl-gold">perspective</span> <span className="hl-coral">misses.</span>
              </h1>
              <p className="lede enter" style={{ animationDelay: '.12s' }}>
                Two AI investigators study the same token from opposite angles, using live CoinGecko market data and Solana on-chain state.
                They cross-examine each other. Every number they use is cited. What can’t be verified is called unknown, never zero.
              </p>
              <div className="hero-finder enter" style={{ animationDelay: '.18s' }}>
                <HeroFinder />
              </div>
              <div className="hero-chips enter" style={{ animationDelay: '.24s' }}>
                <span className="chip chip-live"><span className="dot" />Live data</span>
                <span className="chip">Every figure cited</span>
                <span className="chip">Read-only</span>
                <InstallButton />
              </div>
            </div>
            <div className="hero-visual enter" style={{ animationDelay: '.1s' }}>
              <HeroStage />
            </div>
          </div>
        </section>

        {/* ---------- problem ---------- */}
        <section className="band-sec">
          <div className="wrap">
            <p className="eyebrow reveal">The problem</p>
            <h2 className="h2 reveal d1">One assistant gives one confident story.</h2>
            <p className="lede reveal d2" style={{ maxWidth: '62ch' }}>
              Ask a single model about a long-tail token and it tends to pick a direction, then fill gaps with plausible numbers.
              The same underlying data can support two very different readings. Foton makes both readings argue in the open.
            </p>
            <div className="split reveal d2">
              <div className="split-card gold">
                <p className="mono split-k">Same source · reading A</p>
                <p className="split-q">“Volume is high, so people must be using it.”</p>
              </div>
              <div className="split-mid" aria-hidden="true"><ApertureMark size={64} phase="idle" /></div>
              <div className="split-card coral">
                <p className="mono split-k">Same source · reading B</p>
                <p className="split-q">“Volume is high, but one pool and a few wallets carry it.”</p>
              </div>
            </div>
            <p className="meta reveal" style={{ marginTop: 14 }}>Illustrative readings. No market figures shown.</p>
          </div>
        </section>

        {/* ---------- investigators ---------- */}
        <section className="band-sec" id="investigators">
          <div className="wrap">
            <p className="eyebrow reveal">Meet the investigators</p>
            <h2 className="h2 reveal d1">Different methods. Different evidence. Same rules.</h2>
            <div className="duo">
              <article className="persona gold reveal">
                <div className="persona-art"><LensAvatar size={140} phase="fetching" /></div>
                <p className="mono persona-k">The advocate</p>
                <h3 className="persona-name">Lens</h3>
                <p className="persona-desc">Builds the strongest case that a token’s market activity is real and durable, but only from evidence it gathered itself. Its arcs rotate into focus as it works.</p>
                <ul className="tools">{LENS_TOOLS.map((t) => <li key={t}>{t}</li>)}</ul>
              </article>
              <article className="persona coral reveal d1">
                <div className="persona-art"><ProbeAvatar size={140} phase="fetching" /></div>
                <p className="mono persona-k">The skeptic</p>
                <h3 className="persona-name">Probe</h3>
                <p className="persona-desc">Looks for what could break: who can still mint or freeze, how concentrated supply is, how thin liquidity runs. Its scanning beam sweeps the chain.</p>
                <ul className="tools">{PROBE_TOOLS.map((t) => <li key={t}>{t}</li>)}</ul>
              </article>
            </div>
            <article className="aperture-row reveal">
              <ApertureMark size={84} phase="converging" />
              <div>
                <p className="mono persona-k">Not a third opinion</p>
                <h3 className="h3" style={{ margin: '2px 0 6px' }}>Aperture reconciles</h3>
                <p className="muted" style={{ margin: 0, maxWidth: '70ch' }}>
                  A neutral stage that re-fetches cited figures, runs fixed threshold checks, and writes the report from validated findings only.
                  It cannot introduce numbers that aren’t in the evidence ledger.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* ---------- how ---------- */}
        <section className="band-sec">
          <div className="wrap">
            <p className="eyebrow reveal">How a run works</p>
            <h2 className="h2 reveal d1">Under a minute, from mint address to report.</h2>
            <ol className="steps">
              {[
                ['Identify', 'Confirm the exact mint address. Search results show pools so look-alike tickers can’t slip through.'],
                ['Investigate', 'Lens and Probe call read-only tools in parallel. Each result becomes evidence with an ID like E-00012.'],
                ['Cross-examine', 'Probe challenges Lens’s strongest claim. Lens must maintain, qualify or concede, citing evidence.'],
                ['Reconcile', 'Aperture re-verifies price, runs fixed checks, and separates supported, contested and unknown.'],
              ].map(([t, d], k) => (
                <li key={t} className={`step reveal d${Math.min(k, 3)}`}>
                  <span className="step-n mono">{String(k + 1).padStart(2, '0')}</span>
                  <h3 className="h3">{t}</h3>
                  <p className="muted">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- cross-exam ---------- */}
        <section className="band-sec">
          <div className="wrap xgrid">
            <div>
              <p className="eyebrow reveal">The cross-examination</p>
              <h2 className="h2 reveal d1">Claims have to survive the other side.</h2>
              <p className="lede reveal d2">
                A finding that can’t answer a challenge is marked contested. A concession is shown, not hidden.
                Nothing in the final report reads as safe, a scam, or guaranteed.
              </p>
            </div>
            <div className="reveal d1"><CrossExamDemo /></div>
          </div>
        </section>

        {/* ---------- trust ---------- */}
        <section className="band-sec">
          <div className="wrap">
            <p className="eyebrow reveal">What you can trust</p>
            <h2 className="h2 reveal d1">Built so the numbers can be checked.</h2>
            <div className="trust">
              {[
                ['Evidence IDs', 'Every figure links to the tool call, source and timestamp that produced it.'],
                ['Unknown ≠ zero', 'Missing data stays visibly missing. Gaps are listed in every report.'],
                ['Fresh re-check', 'Cited prices are fetched again before the report and drift is flagged.'],
                ['Your key, in memory', 'Bring your own Gemini key if you like. It lives in this tab only and is never stored.'],
                ['Read-only', 'No wallet connection, no transactions, no trading actions.'],
                ['Real sources', 'Market and pool data from CoinGecko’s on-chain API. Mint and holder data from Solana RPC.'],
              ].map(([t, d], k) => (
                <div key={t} className={`trust-item reveal d${k % 3}`}>
                  <h3 className="h3">{t}</h3>
                  <p className="muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- final ---------- */}
        <section className="final">
          <div className="wrap final-inner reveal">
            <ApertureMark size={96} phase="complete" />
            <h2 className="h2" style={{ textAlign: 'center' }}>Two perspectives. Evidence at the center.</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <StartLink />
              <Link className="btn btn-ghost" href="/methodology">Read the methodology</Link>
            </div>
            <p className="meta" style={{ textAlign: 'center' }}>Research only. Not financial advice.</p>
          </div>
        </section>
      </main>
      <Footer />
    </RevealRoot>
  );
}
