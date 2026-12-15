import Link from 'next/link';
import { Nav } from '@/components/ui/Nav';
import { Footer } from '@/components/ui/Footer';
import { THRESHOLDS } from '@/server/evidence/checks';
import { ASSESSMENT_COPY, METHODOLOGY_VERSION } from '@/shared/types';

export const metadata = { title: 'Methodology · Foton' };

export default function Methodology() {
  return (
    <>
      <Nav />
      <main id="main" className="wrap">
        <header className="doc-head">
          <p className="eyebrow" style={{ margin: 0 }}>Methodology · <span className="mono">{METHODOLOGY_VERSION}</span></p>
          <h1 className="display">How Foton reaches a report, and where it stops.</h1>
          <p className="lede">Foton is a research tool. It describes what it could observe about a Solana token at one moment. It does not tell you to buy, sell or hold anything, and it never calls a token safe or a scam.</p>
        </header>
        <div className="doc-layout">
          <nav className="doc-toc" aria-label="On this page">
            <a href="#sources">Sources</a>
            <a href="#ledger">The evidence ledger</a>
            <a href="#investigators">The investigators</a>
            <a href="#checks">Fixed checks</a>
            <a href="#bands">Assessment bands</a>
            <a href="#limits">Limits</a>
            <a href="#privacy">Your key and your data</a>
          </nav>
          <div className="doc">
            <section id="sources" aria-labelledby="sources-h">
              <p className="doc-n">01</p>
              <h2 id="sources-h">Sources</h2>
            <table>
              <thead><tr><th>Source</th><th>Used for</th></tr></thead>
              <tbody>
                <tr><td>CoinGecko on-chain API (GeckoTerminal)</td><td>Token price, volume, market cap and FDV where available, pools and their reserves, pool age, daily price history, holder summaries when CoinGecko provides them.</td></tr>
                <tr><td>Solana JSON-RPC</td><td>Token program, decimals, supply, mint and freeze authority, Token-2022 extensions, largest token accounts and their owners.</td></tr>
                <tr><td>A connected AI model (free tier)</td><td>Planning which tools to call, writing findings from evidence, the cross-examination and the final summary. Models never fetch data themselves.</td></tr>
              </tbody>
            </table>
            </section>
            <section id="ledger" aria-labelledby="ledger-h">
              <p className="doc-n">02</p>
              <h2 id="ledger-h">The evidence ledger</h2>
            <p>Every tool result is stored on the server as an evidence item with an ID like <code>E-k7m2p</code>, its source, endpoint label and fetch time. Investigators only see evidence they gathered or were shown. When a model writes a finding, Foton checks that every cited ID exists and was visible to that investigator. Numbers in the prose that don’t match a cited item mark the finding <strong>unverified</strong>. Findings that try to give instructions are rejected.</p>
            <p>Missing data is recorded as unavailable. Foton never substitutes zero for an unknown value.</p>
            </section>
            <section id="investigators" aria-labelledby="investigators-h">
              <p className="doc-n">03</p>
              <h2 id="investigators-h">The investigators</h2>
            <p><strong>Lens</strong> (advocate) reads market, pool and price-history evidence and builds the strongest supported case for real activity. <strong>Probe</strong> (skeptic) reads mint state, holder concentration, pools and market data, looking for control and liquidity risks. They run in parallel on separate evidence.</p>
            <p>Then Probe challenges Lens’s strongest claim, or records agreement. Lens must maintain, qualify or concede, citing evidence. The exchange is shown in full.</p>
            </section>
            <section id="checks" aria-labelledby="checks-h">
              <p className="doc-n">04</p>
              <h2 id="checks-h">Fixed checks</h2>
            <p>These run in code, not in a model, so the same evidence always gives the same result. A check with missing evidence reads <strong>unknown</strong>, not clear.</p>
            <table>
              <thead><tr><th>Check</th><th>Flags when</th></tr></thead>
              <tbody>
                <tr><td>Mint authority</td><td>Someone can still create new tokens.</td></tr>
                <tr><td>Freeze authority</td><td>Someone can still freeze holders’ token accounts.</td></tr>
                <tr><td>Concentration</td><td>The largest 10 token accounts hold {THRESHOLDS.top10SharePct}% of supply or more. Pools and exchanges can sit among these accounts, so read this with the owners list.</td></tr>
                <tr><td>Liquidity</td><td>The deepest pool’s reserve is under ${THRESHOLDS.thinReserveUsd.toLocaleString('en-US')}.</td></tr>
                <tr><td>Pool age</td><td>The deepest pool is younger than {THRESHOLDS.newPoolDays} days.</td></tr>
                <tr><td>Token-2022 extensions</td><td>The mint uses extensions such as transfer fees, transfer hooks, a permanent delegate or pausing.</td></tr>
                <tr><td>Freshness</td><td>The price re-fetched at the end differs from the first by more than {THRESHOLDS.priceDriftPct}%.</td></tr>
              </tbody>
            </table>
            </section>
            <section id="bands" aria-labelledby="bands-h">
              <p className="doc-n">05</p>
              <h2 id="bands-h">Assessment bands</h2>
            <table>
              <thead><tr><th>Band</th><th>Meaning</th></tr></thead>
              <tbody>
                {Object.entries(ASSESSMENT_COPY).map(([k, v]) => <tr key={k}><td>{v.label}</td><td>{v.blurb}</td></tr>)}
              </tbody>
            </table>
            <p>Three or more flagged checks give the highest band, one or two give the middle band, none gives the lowest. If fewer than two of the core checks (mint authority, freeze authority, concentration, liquidity) could be evaluated, the report says the evidence is insufficient instead.</p>
            </section>
            <section id="limits" aria-labelledby="limits-h">
              <p className="doc-n">06</p>
              <h2 id="limits-h">Limits</h2>
            <ul>
              <li>A run is a snapshot. Prices, pools and holders change.</li>
              <li>Largest accounts are token accounts. Foton reports distinct owners but cannot always tell a pool, exchange or team wallet apart.</li>
              <li>Holder counts depend on CoinGecko’s coverage and may be missing.</li>
              <li>Free-tier model limits can cut a run short. The report then says what was skipped and falls back to a summary built only from checks.</li>
              <li>Token names, descriptions and links come from third parties and are treated as untrusted text.</li>
            </ul>
            </section>
            <section id="privacy" aria-labelledby="privacy-h">
              <p className="doc-n">07</p>
              <h2 id="privacy-h">Your key and your data</h2>
            <p>Foton is bring-your-own-key: an AI model is already connected on a shared free-tier key with a small per-visitor limit, so you can start right away. You can add your own key in Settings instead. It stays in this browser tab’s memory, is sent only with your requests, and is never stored, logged or put in a URL. Saved reports live in your browser’s local storage only.</p>
            </section>
            <p><Link className="btn btn-primary" href="/investigate">Start an investigation <span className="arr" aria-hidden="true">→</span></Link></p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
