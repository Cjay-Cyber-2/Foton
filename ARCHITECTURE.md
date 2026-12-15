# Foton — Technical architecture & implementation specification

Version 1.0 · 15 December 2026

## 1. Engineering authority

The required outcomes are in PRD. This is a proposed, deliberately concrete reference architecture. Claude should inspect the repository, use the existing viable stack and improve the plan. Do not add infrastructure just to appear sophisticated. The highest risk is live data/model entitlement, so validate that first. Never claim a capability works until tested. Security, privacy, source integrity and competition obligations are non-negotiable.

## 2. Reference stack

- React + TypeScript (Next.js if already suitable, otherwise Vite + a small backend); CSS design tokens, lightweight SVG animation.
- Backend route handlers/server runtime (Node or compatible) for all provider calls, model orchestration and key handling. Hosting: existing Vercel/Cloudflare or equivalent free-capable service after verifying streaming, runtime and timeout limits. No forced vendor choice.
- Gemini Developer API via current official `@google/genai` SDK or direct REST; schema-constrained output and function calling where supported. Verify installed SDK and model capabilities.
- CoinGecko REST adapter, Solana read-only RPC adapter. No smart contract, wallet or write access required.
- Zod or equivalent runtime schema validation; decimal math/BigInt for token amounts.
- Optional server-side bounded cache or existing KV for quotas, runs, deduplication. In-memory cache is development-only unless deployment guarantees single process. Avoid a new database if local session reports suffice.
- Server-Sent Events or fetch-stream NDJSON for public activity; fallback to polling or batched stages if hosting limits demand it.
- PWA manifest + service worker for install and app-shell/offline saved reports; no service worker cache of key-bearing requests.

```
PWA (token finder, two avatars, artifacts, report, settings)
                 │ HTTPS + typed events
                 ▼
Application API (validation, budgets, session, cancel, quota)
                 │
         investigation coordinator
           ┌─────┴─────┐
        Advocate     Skeptic   ← Gemini free-eligible models
           └─────┬─────┘
             evidence ledger ← CoinGecko adapter + Solana RPC
                 │
       cross-examination + validation + neutral synthesis
                 │
          report / partial report / dated replay
```

## 3. Suggested repo organization

```
CLAUDE.md
PRD.md
DESIGN_SYSTEM.md
AGENTS.md
ARCHITECTURE.md
.env.example
src/ (or app/)
  ui/                  launch, research, settings, report
  components/agents/   avatars, evidence, dispute
  server/
    adapters/          coingecko, solana, gemini
    agents/            tools, prompts, coordinator, adjudicator
    evidence/          ledger, normalization, validation
    security/          input schemas, quotas, redaction
    api/               route handlers (framework appropriate)
  shared/              schemas and typed events
public/brand/          SVG and app icons
public/manifest.webmanifest
  ...                  service worker strategy, framework dependent
tests/                 unit, integration, browser smoke tests
README.md              setup and competition details
```

These five briefing documents are the initial pack, not a replacement for README or implementation files. Adjust paths for existing code. Keep server-only modules physically isolated from browser imports; audit bundle.

## 4. Configuration and preflight

Example `.env.example` (no real secrets; all listed values placeholders):

```dotenv
GEMINI_API_KEY=
GEMINI_INVESTIGATOR_MODEL=gemini-3.5-flash-lite
GEMINI_ADJUDICATOR_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
COINGECKO_PLAN=demo
COINGECKO_API_KEY=
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
MAX_RUN_MODEL_CALLS=8
MAX_RUN_SECONDS=75
GUEST_RUNS_PER_SESSION=3
ENABLE_GUEST_MODE=true
```

Suggested values only; measure platform limits. Never put provider keys in `VITE_`, `NEXT_PUBLIC_` or client bundles. Runtime preflight must test a tiny structured text generation on each configured Gemini model; `listModels` alone does not prove free generation entitlement. Test actual CoinGecko endpoint access under the supplied plan and Solana RPC methods. Capture sanitized statuses only. Confirm the founder's Gemini project is on free tier with no enabled billing or paid fallback; free-tier eligibility varies with project/account/region and current terms. If free-only access cannot be verified for the default key, disable default live mode until it is resolved rather than unexpectedly spending money. BYOK cannot prove a user's billing tier; disclose user key uses their project's quota and billing settings, use only free-tier-listed model IDs, require explicit opt-in if user's own project might incur charges.

## 5. Gemini free-tier and BYOK architecture

Official pricing lists free standard text input/output for `gemini-3.5-flash-lite` and `gemini-3.8-flash` as of research date. Free tier is restricted; Google Search grounding and paid features are not needed. Google can change model eligibility, rate limits and availability. Sources:
- https://ai.google.dev/gemini-api/docs/pricing
- https://ai.google.dev/gemini-api/docs/rate-limits
- https://ai.google.dev/gemini-api/docs

### Default guest mode (required)

Founder supplies one legitimately configured free-tier server key. No account or wallet required. A guest can immediately investigate while quota permits. Server enforces anonymous session and IP-based fair-use limits (trusted proxy configuration, privacy-preserving hashed identifiers, expiry), plus global concurrency/token/request budget and emergency kill switch. Use durable atomic counters in serverless deployments; if not available, use hosting's supported limiter and conservative fail-closed guest behavior. Model rate limits are generally per project, not per API key; do not rotate keys/projects to evade quotas. Budget at most a few demo investigations per guest, with adjustable global capacity based on measured limits. Respect provider Retry-After and 429; no retry storm.

### Optional personal key (required)

Settings → Use my Gemini API key → masked input → optional connection check → explicit use. Explain where to obtain a key and that the user's Google project may be billed depending on its settings. Never ask for or embed founder credentials in source. Transmit BYOK only over HTTPS in request body or dedicated protected header, never URL. Keep in client memory by default, not localStorage, cookies, URL, service worker or analytics. Use request-scoped server credential; do not retain beyond run. If architecture requires an async job, use short-lived encrypted storage bound to session, with expiry and explicit disclosure; prefer simpler streaming to avoid storage. Clear on reload/logout/user action. Disable logs/APM capture of headers/body containing keys. Reject unexpected key formats and size without echoing. No unapproved third-party key validation. Rate limit BYOK too to protect CoinGecko/RPC; don't charge the founder on BYOK failure unless user explicitly switches mode. No BYOK key persistence in saved report, export or replay.

### Failure UX and quota

- 401/403: sanitized invalid or unauthorized key/model message; offer edit/test, not silent fallback to paid model.
- 429: clear "Shared AI quota reached" or "Your project's quota reached"; allow BYOK, later retry or genuine recorded report. Do not claim reset time unless provider gives it.
- Timeout/5xx: bounded exponential backoff with jitter, retry only within remaining run budget; partial report if useful.
- A user with personal Gemini key still relies on app's data-provider quotas. Explain this separately.
- Cache normalized public market data briefly with exact fetched time; report cache must be labeled. Avoid sharing private user content across sessions.
- Save a genuine dated run after testing and within data provider terms for demo fallback. Clearly indicate replay and no live model/data invocation. Never pass off a recorded report as a current live run.
- Explain Google's free-tier data-use terms; do not send private financial information, secrets or identifying user details to models. All research inputs should be public token identifiers and evidence.

## 6. CoinGecko adapter

The complimentary Analyst access application deadline was Dec 12 23:59 UTC. If the founder already has a valid key, configure it; otherwise obtain a Demo key via the official API signup and verify accessible endpoints. Do not assume Pro endpoints can be used on Demo or claim late access guaranteed. Use official plan docs, no scraping or quota evasion. Required attribution wherever CoinGecko data is shown: consult https://brand.coingecko.com/ and competition rules. Use direct source pages and clear provider labels.

| Candidate endpoint | What to retrieve | Fallback |
|---|---|---|
| `/onchain/networks/solana/tokens/{mint}` | Token price, identity, market data when available | Contract lookup for listed assets or onchain simple token price if available |
| `/onchain/networks/solana/tokens/{mint}/pools` | Covered top pools and their activity/depth | Only supported pool/price endpoint; mark liquidity unknown if inaccessible |
| `/onchain/networks/solana/tokens/{mint}/info` | Metadata/security fields if actually entitled | Solana-native mint/account data; no fabricated flags |
| Supported market history or pool OHLCV | Actual time series | Omit chart; show snapshot as a snapshot |
| `/search` or supported onchain search | Candidate token lookup | Exact mint input is enough for MVP |

These are candidate path families; verify actual path, headers, schema and plan eligibility against docs and key. Demo typically uses `https://api.coingecko.com/api/v3` and `x-cg-demo-api-key`; Pro uses `https://pro-api.coingecko.com/api/v3` and `x-cg-pro-api-key`. Use plan-appropriate configuration and never reveal keys in URL. Endpoint references:
- https://docs.coingecko.com/reference/token-data-contract-address
- https://docs.coingecko.com/reference/top-pools-contract-address
- https://docs.coingecko.com/reference/token-info-contract-address
- https://docs.coingecko.com/ (Demo API reference, authentication, limits, endpoint overview)

Prefer actual `price_usd`, covered pool reserve and time-windowed volume when returned; parse numbers safely. Null market cap is unknown, not zero; distinguish FDV. Pool reserve is not guaranteed executable liquidity for a specific trade. Do not aggregate overlapping or incomplete pools as total market liquidity. Respect token base/quote orientation and units. All provider timestamps and fetch timestamps must be recorded separately if available. No number invented to fill a visual. CoinGecko must be central to the report, not ornamental.

## 7. Solana adapter

Official RPC docs: https://solana.com/developers/docs/rpc/http and https://solana.com/developers/docs/rpc/http/gettokenlargestaccounts.

Candidate methods (read-only allowlist): `getAccountInfo` (validated parsed mint with correct owner program), `getTokenSupply`, `getTokenLargestAccounts`, optional `getMultipleAccounts` for parsed account ownership if supported. Use consistent commitment such as confirmed; record slot/context and fetch time where available. Public RPC may limit or disable some calls; use legitimately configured RPC if available, otherwise degrade explicitly. No wallet connection or signature needed.

Validation:
- Validate base58 decoded address length (32 bytes) with SDK; confirm mint account owner is a recognized token program and parse result is mint, not token account or arbitrary program.
- Support SPL Token and Token-2022 only where correctly parsed. Expose unsupported extension effects as unknown. Mint authority and freeze authority fields may have distinct meaning; never say no risk because one authority is null.
- Token amounts represented as base units (strings), decimals explicitly matched. `largest_accounts_share = sum(covered account raw balances) / total raw supply`, only if same mint, comparable observation and positive supply. Use integer/decimal-safe computation; display e.g. top 20 token accounts' share of observed supply, not all holders or unique wallet owners. `getTokenLargestAccounts` returns up to 20 token accounts. Distinguish vault, exchange, program and token-account ownership where known; don't infer identity without verified data. If RPC calls are at different slots, note this and avoid false precision.
- Validate derived values; reject impossible ratio, unit mismatches and partial arithmetic. Do not imply circulating supply when denominator is total mint supply. Unknown is not zero.

Example evidence source links: https://explorer.solana.com/address/{mint} and supported CoinGecko token page/market link. Never embed auth query params. Include method/field metadata so a developer can reproduce observations.

## 8. API surface (proposed)

| Route | Purpose |
|---|---|
| `GET /api/health` | Sanitized readiness, available modes, no secrets or raw provider response |
| `GET /api/tokens/search?q=...` | Bounded search; candidate canonical mint list; exact address alternative |
| `POST /api/investigations` | Validate mint, mode and optional request-scoped BYOK; return streamed run events or job ID |
| `GET /api/investigations/{id}` | Session-bound status/report; only if job model requires it |
| `POST /api/investigations/{id}/cancel` | Abort or mark cancelled, with session access control |
| `POST /api/key/test` | Validate user key with minimal generation request; no persistence |
| `GET /api/examples/{id}` | Real dated recorded investigation, provider-term compliant |

Streaming POST can use `fetch` + ReadableStream and parse SSE framing or NDJSON; browser EventSource alone cannot send POST body/BYOK. Never place a key in query string. If separate SSE connection needed, use opaque session-bound run token with short TTL and authenticated route, not credentials. Send heartbeats where necessary; no fake progress. Choose polling fallback if platform buffers streams. Sequence events and dedupe on reconnect; partial status honest. Set `Cache-Control: no-store` for live sensitive routes and key tests. Enforce CSRF/origin policy for cookie-auth mutations, safe same-origin CORS and body limits. No arbitrary URL fetching or unbounded user-specified tool inputs.

## 9. Data storage, privacy and security

- Public evidence ledger can live in run memory with immutable IDs; persistent store optional. Session reports isolated by unpredictable IDs and ownership checks; no ID-based data leaks.
- Browser saved reports: opt-in, IndexedDB/local data, delete action; no key or sensitive user data. Only store permitted public data/derived reports under provider terms; avoid redistributing raw paid API datasets. Retention and freshness labeled. Public share/export opt-in; scrub session information.
- Sanitize all rendered token names, metadata and model output; no unsafe HTML. Link allowlists/`noopener` as appropriate. No arbitrary links from model as verified sources.
- Secure headers, CSP appropriate for PWA, TLS, input/output schemas, provider timeouts, bounded concurrency, retry budgets, dependency and secret scans. Redact headers, env, error traces and logs. Avoid server-side request forgery by fixed hosts and validated path segments; no user-controlled provider URLs in public API.
- Use only public market/on-chain data; do not request wallet private keys, seed phrases or personal financial details. Read-only scope is deliberate.
- The app is research/education, not a licensed financial adviser. No guaranteed risk score or automated execution. Distinguish data from interpretation; show limitations and timestamp prominently.

## 10. PWA implementation

Installability is a user experience requirement, not native Seeker mobile submission. Provide manifest `name: Foton`, `short_name: Foton`, `start_url: /`, `scope: /`, `display: standalone`, theme/background colors, icon sizes 192 and 512 plus maskable variant. HTTPS; service worker scoped to app. Cache app-shell/static hashed assets only, use versioned invalidation and offline fallback. Never cache key-test, live investigation requests or user secrets; network-first for fresh data, saved reports only offline with date/mode. Show offline banner and disable new live investigation while disconnected. Respect platform-specific install behavior (iOS Add to Home Screen instructions, Chromium prompt only when available); do not claim universal install support. Test actual manifest/service-worker registration and install on supported browser. Keep guest flow usable in standard browser without installing.

## 11. Testing and deployment gate

- Unit: mint validation, numeric calculations, schemas, evidence ID/content matching, unavailable versus zero, prompt injection guard, quota counter, redaction.
- Integration: actual configured provider calls with small budgets; recorded fixtures for error paths; model schema/tool loop; concurrent requests; cancellation/timeout.
- Browser: guest run, BYOK run if a legitimate test key available, 429/403 state, partial result, mobile, reduced motion, install/offline, export, no exposed keys in bundle/network logs beyond intentional BYOK request.
- Deployment: environment configured securely; fresh browser test on production URL; provider accessibility from host; no auth gate; check server runtime limitations. Log sanitized run metrics. Use actual observed results in README. If live path is blocked, fix it before submission; replay is a fallback not a replacement for working app.
- Source control: `.env.example`, `.gitignore`, remove accidentally committed secret from history and rotate it, verify no keys in video or screenshot. Do not push secrets or expose paid credentials.
