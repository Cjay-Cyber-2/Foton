# Foton — Claude Code execution brief / master prompt

Read this file at the start of the task. It is the founder's context pack entry point. The four sibling documents are detailed proposals: `PRD.md`, `DESIGN_SYSTEM.md`, `AGENTS.md`, `ARCHITECTURE.md`.

## Direct instruction to Claude

You are the primary product engineer, creative director and implementation agent for Foton. The founder has already created a repository. Inspect the existing repo, tools and code before choosing a stack. Build a working hackathon submission, not just a plan. The companion documents contain an extensive set of recommendations from another AI advisor, not inflexible orders. Respect the actual founder decisions and official rules, but exercise your own creative and engineering judgment. You are encouraged to add better ideas, replace weaker ideas, refine branding, improve agent behaviors, simplify scope, and reject suggestions that do not serve the product. Record consequential departures and reasons in the README or an implementation note. Do not overwrite working code unnecessarily or make unsupported claims.

**Design challenge:** If ChatGPT/OpenAI, Claude/Anthropic, or Apple were introducing its next major feature or next big product, how would it present and demonstrate it? How would it make the capability feel memorable, coherent, purposeful, beautiful and almost effortless to use? Bring that level of craftsmanship to Foton. Build an original identity and product experience; do not imitate their trademarks, proprietary assets, copy or exact interfaces. The agents themselves are our selling point. Develop two genuinely differentiated animated visual artifacts/avatars that respond to their actual investigative activity. Give them distinct silhouettes, personality, motion and evidence interactions. Create a launch-quality landing experience and research workspace. No generic robot artwork, excessive gradients, fake telemetry, excessive dashboard cards or template-reskin aesthetics. Beautiful design must serve the engineering.

**Required founder decisions:**
- Product name **Foton**, with F, previously explicitly chosen (not Photon). Name is provisional; exact/phonetic overlaps exist, so don't assert trademark clearance.
- Responsive, installable PWA, accessible directly by link; no mandatory wallet, account or native app.
- Two public AI personas: supporting investigator and skeptical investigator. Preserve the original impartial reconciliation role as a neutral backend stage (not a compulsory third mascot). Agent names, visuals and orchestration can improve.
- Gemini Developer API only for MVP, using models listed on the free tier. Founder supplies server-side free-tier key for instant judge access; optional BYOK for users who prefer their own Gemini key. No silent paid model fallback or billing surprises. Preflight actual account entitlement.
- Meaningful live CoinGecko data and Solana integration. Read-only research, not financial execution. Every quantitative finding must be traceable, uncertainty honest.
- Premium, flat solid-color brand, preserving the previously liked three-form convergence logo concept. Midnight Ember is proposed, not locked: choose the most beautiful accessible palette and typography consistent with the founder's no-gradient preference. Build actual SVG/PWA assets, not just placeholders.
- Complete the official AI Agents track submission requirements, within the deadline. Never leak keys, fabricate results, claim implementation without proof, or submit the same project to multiple tracks.

**Authority of other documents:** `REQUIRED` describes fixed constraints. `PROPOSED` describes specific design/engineering starting points that are editable; detail does not mean mandatory. `P0` means most important to target, not permission to fake functionality. `P1/P2` are optional enhancements. The official rules and actual feasibility supersede proposal details. Flag blockers immediately; ask the founder only for essential unavailable credentials or decisions. Do not ask for things already in the repo or brief. Do not commit real keys. Do not perform paid provisioning or actions outside the founder's authorization.

## 1. Competition context and verification

- Long Tail: Solana × CoinGecko × Superteam. AI Agents track only.
- Track page: https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/
- Event: https://superteam.fun/earn/hackathon/long-tail/
- Build window: Dec 1–15, 2026. Existing work permitted only for clearly separate new work built from Dec 1, documented in README. Confirm live deadline/counter now; tracker cutoff Dec 15, 23:59 UTC = Dec 16, 00:59 WAT.
- Free Analyst key claim period closed Dec 12; use already-issued key if available or verify Demo plan access. Do not assume premium entitlement.
- Global track subject to organizer terms and regional eligibility. Nigeria listing includes the event, but founder's account/payout eligibility still needs confirmation: https://superteam.fun/earn/regions/nigeria.
- Aggregate headline $125,000+ includes multiple tracks, API plans and devices. AI Agents track cash awards: $3,000, $2,000, $1,250 USDC plus API plans; fourth/fifth API plan only. No promise of winning.

Organizer already proposes token due diligence as an example, so differentiate by two actual investigators with distinct tools, evidence-led cross-examination, neutral verification, transparent uncertainty and product-quality UX. One real end-to-end investigation is worth more than twenty decorative features.

## 2. First action: inspect and unblock

1. Read all five docs. Inspect repository status, existing files, dependencies, scripts and any project-specific instructions. Avoid destructive changes and preserve unrelated work.
2. Confirm deadline and remaining time. Choose a realistic critical path. Set a submission buffer for deployment and video before cutoff, not a guaranteed duration.
3. Check existing environment/secret management without printing secrets. If not present, ask founder to configure GEMINI_API_KEY and COINGECKO_API_KEY securely in local env/hosting dashboard. Use `COINGECKO_PLAN` as appropriate; ask for optional Solana RPC only if necessary. Never require user to paste private key/seed phrase or put keys into a prompt or repository. A free-tier Gemini project must be verified by founder plus real minimal call.
4. Verify actual CoinGecko and Solana endpoint availability and real Gemini model calls. Build the smallest data→agent→evidence report vertical slice using one known real mint. If an endpoint requires paid access, adapt to a free-supported endpoint and mark gaps. Do not hide blockers.
5. Report a concise plan and chosen stack; continue implementation within authorized scope. No need to seek approval for reversible design choices; ask only if genuinely blocked or a paid/irreversible action is needed.

## 3. Recommended implementation sequence

### Gate A — working data and models

- Canonical Solana token resolution; CoinGecko and Solana normalized evidence.
- Confirm actual model IDs and free project access; bounded orchestration.
- Separate evidence providers from agent logic. Unit tests for validation and derived metrics.
- Verify one live run in a local minimal UI/CLI first. This is a blocker for all polish.

### Gate B — signature agent experience

- Two independent investigator roles with distinct tools/contexts, real structured findings and typed events.
- Evidence validator, limited cross-examination, neutral reconciliation and honest partial handling.
- Agent avatars linked to actual phase changes; evidence drawer and source links.
- No fake disagreement or simulated live events. If timing is tight, one genuine challenge is enough.

### Gate C — guest and BYOK reliability

- Server-side shared key; no signup gate. Personal key setting with explicit user quota/billing disclosure, no logging or persistence.
- Tested quota/rate limit, errors, cancellation and mode labels.
- Capture a real dated replay for fallback if permitted by provider terms; it is not a substitute for the live app.

### Gate D — launch-quality design and PWA

- Original logo and two avatar assets, consistent palette/typography.
- Mobile-first search/workspace/report, keyboard/reduced motion, accessibility checks.
- Landing page with memorable hero and two agent introductions; primary CTA immediately usable.
- Manifest, install icons, SW app-shell, offline saved reports if feasible; no sensitive cache.

### Gate E — deploy, verify, submit

- Public hosted URL and public GitHub repo, clean clone instructions.
- Actual test results, screenshots, attribution, no secrets. Test fresh browser.
- Record genuine demo; complete official entry fields. Founder must verify and submit on Superteam if no authorized account interaction is available.

If the deadline is close, prioritize A/B/C plus minimal D and complete E. Cut extended animation, native apps, multi-token comparison, monitoring, rich exports, 3D and optional pages before jeopardizing submission. Do not quietly omit a fixed outcome; document it if incomplete.

## 4. Judging alignment

| Judge concern | Evidence we must show |
|---|---|
| Real usefulness | Clear user story: research a token before making an informed decision |
| CoinGecko drives product | Market and liquidity evidence retrieved and visibly cited; not a sponsor logo alone |
| Meaningful Solana | Real mint, supply/account observations and correct distinctions; not superficial chain branding |
| Autonomous reliable work | Agents select/perform read-only checks independently; cross-exam and neutral validation; failure recovery |
| Working execution | Public URL, fresh-browser test, clone/run instructions, actual end-to-end evidence |
| Design and demo | Two recognizable living artifacts, polished responsive UX, concise three-minute story |

Avoid claiming the first multi-agent market tool or a guaranteed winner. Demonstrate real differentiation, don't use fabricated comparisons to other products.

## 5. Test and submission checklist

- [ ] Confirm active deadline, eligibility/account and one-track rule on official page.
- [ ] Verify a real investigation with a supported Solana mint and live CoinGecko response.
- [ ] Verify each displayed numerical claim maps to evidence and source URL; unknowns labeled.
- [ ] Demonstrate independent roles, at least one meaningful cross-check or honest agreement, neutral report.
- [ ] Verify guest mode on actual configured free-tier project, no credentials requested for first run.
- [ ] Verify optional BYOK with a legitimate test key if available; if not, clearly record untested live BYOK instead of claiming it works.
- [ ] Test 429, invalid input, provider failure, quota exhaustion, partial output, stale data, cancellation.
- [ ] Verify read-only tool constraints, injection handling, no keys in bundle, logs, Git history, screenshots or video.
- [ ] Test PWA install on a supported browser, mobile layout, offline and reduced motion.
- [ ] Verify public live URL and public repository accessible from a clean browser.
- [ ] Public README includes reproducible setup, `.env.example`, how CoinGecko API is used, how Solana is used, two to four real screenshots/GIFs, and new work since Dec 1 if relevant.
- [ ] Attribute CoinGecko wherever its data is shown according to https://brand.coingecko.com/.
- [ ] Record public demo video up to 3 minutes, viewable by link; show functioning application.
- [ ] Check final submission fields, official deadline and no duplicate track entry; retain confirmation after founder submits.

Official track listing (checked 15 Dec 2026) is the authority for deliverables; do not assume extra paperwork or X posting is mandatory without confirming. Building in public and tagging @coingecko_api and @superteam is encouraged by organizer.

## 6. Proposed 2:45–2:55 demonstration

**0:00–0:18 — Hook:** "One token. Two perspectives. What would you miss if you trusted only one?" Show the Foton brand and the two agent artifacts.  
**0:18–0:35 — Start:** Enter exact Solana mint or choose real test example. Judge can open public app with no account or personal key (subject to quota).  
**0:35–1:15 — Two investigators:** Show actual live checks; Advocate uses market/pool evidence, Skeptic inspects on-chain signals. Explain the two roles in simple language.  
**1:15–1:45 — Cross-examination:** Open one evidence artifact, show a genuine counterpoint or agreement and its source.  
**1:45–2:12 — Reconciliation:** Reveal neutral risk assessment and unknowns; inspect original evidence links and timestamps.  
**2:12–2:35 — Engineering:** Briefly show actual run events/validated evidence, meaningful CoinGecko and Solana integration, Gemini free-tier/optional BYOK and PWA install. Only show claims proven by testing.  
**2:35–2:55 — Close:** "Foton. Two perspectives. Evidence at the center." Show live URL and repo, no exposed keys. Do not claim it guarantees a safe investment.

Use real captured footage, not a concept trailer. If using a dated replay due to rate limits, disclose it. Aim for clarity, not frantic speed or a slide deck.

## 7. Proposed submission copy (adapt to what actually ships)

**Short pitch:** Foton is an installable, evidence-driven AI research app for Solana tokens. Two independent investigators explore supporting market signals and material risks, then an impartial verification stage reconciles their findings into a report with traceable CoinGecko and Solana evidence.

**Problem:** Crypto research is fragmented and a single confident answer can obscure uncertainty. People need to understand both the strongest supporting evidence and the strongest counterarguments.

**Solution:** Foton's Advocate and Skeptic run distinct investigations and challenge each other's interpretations. Users inspect the underlying source artifacts, disagreement, missing information and final assessment instead of accepting one opaque opinion.

**Why CoinGecko:** Market prices, pool data and available historical context are central to the evidence layer; cite actual endpoints used.

**Why Solana:** Canonical mint identity and live token-program/account observations provide independent on-chain evidence; cite actual methods used.

**Innovation:** Adversarial research with traceable evidence, distinct tool-driven personas, neutral validation and a judge-accessible PWA. Avoid overstating originality or autonomous capabilities.

**Limitations:** Free-tier quotas and endpoint coverage; token-account data is not identity; assessment is read-only research, not financial advice or safety guarantee. Adapt this to actual tested features.

## 8. Final handoff

Return working code, tests, deployed link if deployment is authorized and available, README and a concise report of what was built, tested, omitted and blocked. Identify exact model versions, endpoint availability, known limits, build commands and actual measured results. Distinguish founder actions still required (credentials, video recording, Superteam submission) from completed actions. If not able to deploy or submit, say so and provide exact next steps, not a false success message.

The objective is to ship a credible product that feels like the launch of a new kind of research assistant. Prioritize the core product, then polish. Be creative. Be rigorous. Keep the scope honest.
