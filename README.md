# Foton

**See what one perspective misses.**

Foton is an installable web app that researches any Solana token with two AI investigators who work from opposite angles. **Lens** (the advocate) builds the strongest evidence-backed case that the token's market activity is real. **Probe** (the skeptic) looks for control risks, concentration and thin liquidity. They cross-examine each other, then a neutral stage called **Aperture** re-checks cited figures, runs fixed threshold checks and writes a report that separates what is supported, contested and unknown.

Built for the CoinGecko × Superteam × Solana **Long Tail** hackathon, AI Agents track.

Every number in a report links to an evidence record with its source, endpoint and fetch time. Missing data is shown as unavailable, never as zero. Foton is read-only research, not financial advice.

## What's in the app

| Page | What it does |
| --- | --- |
| `/` | Launch page: token finder, the two investigators, an illustrative cross-examination and a sample report |
| `/investigate` | Live research workspace: both agents' tool calls and evidence stream in, then the cross-examination and the report |
| `/reports` | Reports saved on this device, with Markdown and JSON export |
| `/methodology` | Sources, the evidence ledger, the fixed checks and their thresholds, assessment bands and limits |
| `/offline` | Offline fallback for the installed app |

API routes (all server-side, keys never reach the browser):

- `POST /api/investigations` streams NDJSON run events (`run.started`, `agent.phase`, `tool.started`, `evidence.created`, `finding.created`, `dispute.created`, `check.created`, `report.ready`, …)
- `GET /api/tokens/search?q=` resolves a name or ticker to Solana mints, with pool context so look-alikes are easy to spot
- `POST /api/key/test` checks a bring-your-own Gemini key with one tiny request
- `GET /api/health` shows configuration (never secrets)

## How a run works

1. **Identify.** The user confirms an exact mint address.
2. **Investigate.** Lens and Probe each ask Gemini for a short plan, then run read-only tools in parallel. Every tool result becomes an evidence record with a server-generated ID (`E-xxxxx`).
3. **Cross-examine.** Probe challenges Lens's strongest finding, or records honest agreement. Lens maintains, qualifies or concedes, citing evidence.
4. **Reconcile.** Aperture re-fetches the price, fills any evidence gaps for the checks, runs the deterministic checks, assigns an assessment band, and asks Gemini for a neutral synthesis that may only cite existing evidence. If the model is unavailable, a rules-only summary is written and the report is labelled partial.

Findings are validated in code: cited IDs must exist and be visible to that investigator, unmatched figures in the prose mark a finding *unverified*, and text that looks like instructions is rejected. A run makes at most 8 Gemini requests (7 in a normal run).

## Data sources

- **CoinGecko on-chain API.** With `COINGECKO_API_KEY` set, Foton calls `api.coingecko.com/api/v3/onchain` (or the Pro host). Without a key it uses `api.geckoterminal.com/api/v2`, CoinGecko's public on-chain API with the same schema. Endpoints used: token, token pools, token info (holders), pool daily OHLCV and pool search.
- **Solana JSON-RPC** (read-only allowlist): `getAccountInfo` (jsonParsed), `getTokenSupply`, `getTokenLargestAccounts`, `getMultipleAccounts`. Share math is done with BigInt.
- **Google Gemini Developer API**, free tier only, called with `generateContent`, JSON output and a response schema. Models are tried in the order you configure; a model that doesn't exist for your key is skipped for ten minutes and doesn't use up the run's budget.

## Run it locally

Requires Node 20 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in GEMINI_API_KEY and SESSION_SECRET
npm run dev
```

Open http://localhost:3000.

Other scripts:

```bash
npm test          # unit + pipeline tests with mocked providers
npm run lint      # TypeScript type check
npm run build     # production build
npm run icons     # regenerate brand icons from src/shared/brand-paths.json
```

## Deploy (Vercel, free plan)

1. On vercel.com, choose **Add New → Project** and import this GitHub repository. The defaults for Next.js are correct.
2. Under **Environment Variables**, add:
   - `GEMINI_API_KEY`: a free-tier key from Google AI Studio. Paste it only into Vercel, never into a chat or the repo.
   - `SESSION_SECRET`: any random string of 32 or more characters.
   - Optional: `COINGECKO_API_KEY` (a free CoinGecko Demo key) for steadier rate limits.
   - Optional: `SOLANA_RPC_URL` from a free Helius, Triton or QuickNode account. The public Solana endpoint rate-limits `getTokenLargestAccounts`, so a free provider URL makes holder checks more reliable.
   - Optional: `GEMINI_INVESTIGATOR_MODELS` and `GEMINI_ADJUDICATOR_MODELS` to match the models your key can use (see `.env.example`).
3. Deploy, then open `/api/health` to confirm the configuration, and run one investigation (for example JUP or BONK from the example chips).

The streaming route sets `maxDuration = 60`, which fits Vercel's free plan.

## Security and privacy

- Server keys are read from environment variables only and are never sent to the browser, logged or written into events. Logs pass through a redaction filter.
- A visitor's own Gemini key (optional, in Settings) lives only in that tab's memory. It is sent in the body of their own run requests over HTTPS and is never put in a URL, local storage, cookies, the service worker or logs.
- Guest runs are limited by an HMAC-signed cookie, a per-instance hashed-IP limiter and a cap on concurrent runs.
- Token names, descriptions and links from providers, and all model output, are treated as untrusted text: cleaned, length-limited and never rendered as HTML.
- Strict security headers and a content security policy are set in `next.config.mjs`. The service worker never caches `/api`.

## Design

Midnight Ember palette (solid colours, no gradients in the identity). The launch page is an editorial sequence, one idea per scroll scene: the hero bench where Lens and Probe converge on the Aperture as you scroll, the problem (one number, two honest readings), Lens, Probe, a pinned cross-examination, a sample report rendered as a bone "paper" document, sourcing and limits, then the close. Inter carries all display and UI type, Space Grotesk is kept for the wordmark only, and IBM Plex Mono is used for evidence. Real reports in the workspace use the same paper treatment.

Lens and Probe are SVG artifacts with distinct geometry and motion vocabularies driven by real run phases. Scroll motion only animates transforms and opacity, pauses off-screen and in hidden tabs, and resolves to a static composed state under `prefers-reduced-motion` or the in-app Motion setting (Settings → Motion → Reduced, which sets `html[data-motion='off']`). Content is fully visible without JavaScript.

Hero imagery uses a small slot system (`src/components/brand/`): `<BrandImage slot="lens-object" />` renders `/public/assets/<slot>.webp|png` when present and a code-drawn placeholder otherwise, in a fixed-ratio box. The image request list and prompts are in [`DESIGN_ASSETS.md`](DESIGN_ASSETS.md).

All landing content that looks like data (the cross-examination and the sample report) is labelled illustrative, uses placeholder evidence IDs, and shows no market figures.

## Known limits

- A run is a snapshot; data changes.
- Largest accounts are token accounts. Foton reports distinct owners but can't always tell pools, exchanges and team wallets apart.
- Holder counts depend on CoinGecko coverage.
- The guest limiter is per server instance, which is enough for a demo but not a hard global limit.
- Free-tier Gemini quotas can end a run early. The report then says so and falls back to checks-only reasoning.

## Testing status

- 24 automated tests pass, including full pipeline runs with mocked CoinGecko, Solana and Gemini responses (normal run, honest agreement, quota exhaustion, RPC outage).
- The production build passes, and the UI was checked at phone and desktop widths with a recorded mocked run.
- Dec 15, 21:10 UTC: the finished report was redesigned to lead with one plain verdict, check tiles and three key numbers, with the agents, evidence records and the debate behind "See the full investigation". Checked on the live site at 500px width with a saved real BONK report. A fresh live run after this change was not possible from the test browser because its 3 guest runs for the day were used; the server pipeline itself was not changed apart from error-message wording.
- Live end-to-end runs on the deployed app (https://foton-web.vercel.app) on 15 Dec 2026, guest mode, shared free-tier Gemini key, no CoinGecko key (GeckoTerminal public API):
  - **BONK** (`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`): complete report in 19.0s, 25 evidence records, 8 model calls (gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-3.8-flash). Probe challenged Lens's liquidity claim and Lens qualified it; the neutral synthesis was written by the model.
  - **JUP** (`JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`): findings and cross-examination ran; the report came back partial because the per-run call budget (then 8) ran out before the synthesis. The default budget is now 12.
  - Also checked live: token search, mint confirmation, evidence drawer with source links, saving and reopening reports, methodology, offline page, settings, the guest run limit message, and phone width.
- Not tested live: a personal (BYOK) Gemini key, because no test key was available, and PWA install on a phone.

## License

All rights reserved by the repository owner unless a license file says otherwise.
