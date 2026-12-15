# Foton — Product requirements document

**Version:** 1.0 · 15 December 2026  
**Product:** Foton (F, not Photon) · installable progressive web app  
**Competition:** Long Tail — CoinGecko × Superteam × Solana, AI Agents track  
**Owner:** Project founder · **Implementation lead:** Claude Code

## 0. How to use these documents

This pack specifies the agreed product direction and detailed design/engineering proposals. It is not a cage for the implementing agent. **REQUIRED** identifies founder decisions, safety/integrity constraints and competition obligations. **PROPOSED** identifies a strong starting point to evaluate and improve. **LATER** is deliberately outside the initial submission scope. Claude may select better technologies, interactions, visual treatments and agent strategies; record material changes and reasons in the repository. Do not silently remove required outcomes. Do not interpret a suggested detail as mandatory merely because it is precise. The official competition rules override this pack.

Read `CLAUDE.md` first, then this file, `DESIGN_SYSTEM.md`, `AGENTS.md` and `ARCHITECTURE.md`.

## 1. Executive summary

Crypto information is abundant but fragmented. A person researching an unfamiliar Solana token has to interpret price movements, liquidity, pool activity, mint settings and concentrated holdings; a single chatbot can overstate its confidence or repeat an attractive narrative. Foton brings two distinct investigators together, deliberately looking at the same asset from opposite angles. A neutral adjudication engine verifies evidence, resolves disagreements where possible and produces a transparent report.

**Core promise:** See both sides before you decide.

**Product line:** Two perspectives. Evidence at the center.

**Alternative campaign:** Don't trust one perspective.

**One-sentence pitch:** Foton is an adversarial AI research team that investigates Solana tokens with live CoinGecko market data and on-chain evidence, then shows what is supported, contested or unknown.

The project is read-only research, not a trading terminal, wallet, price predictor or investment adviser. A risk assessment is not a guarantee of safety or a recommendation to buy or sell.

## 2. Fixed decisions and open creative choices

| Required outcome | Proposed implementation / freedom |
|---|---|
| Name spelled **Foton** | Lowercase `foton` wordmark; provisional brand, not trademark clearance |
| Responsive installable PWA | React/TypeScript and existing repo-compatible stack |
| Two public-facing AI personas with clear identity and distinct tools/objectives | The Advocate and The Skeptic; Claude may propose stronger individual names |
| Neutral evidence reconciliation | Arbiter as an internal third model role or deterministic + model synthesis, not a third public mascot |
| Gemini Developer API, free-tier model allowlist | Flash-Lite for investigations, Flash for synthesis if available; all-Lite fallback |
| Immediate guest access with founder's server-side free-tier key; optional Gemini BYOK | Anonymous session quota + request-scoped key; no account gate |
| Meaningful real CoinGecko and Solana data | REST + read-only Solana RPC; endpoint choice depends on entitlement |
| Traceable evidence and honest uncertainty | Evidence ledger, cross-examination, report with source links |
| Original premium visual identity; solid-color logo | Midnight Ember design direction; adapt with taste and contrast |
| Functional hosted app and open public repo | Deployment provider based on existing stack and streaming limits |

The founder previously approved the spelling Foton and a three-role workflow; the current brief refers to two personas. We interpret this as two marketed investigators plus a neutral adjudication layer. If Claude makes that layer more visible, it must not impersonate a third investigator or imply independent external auditing.

## 3. Audience and problem

Primary user: a retail crypto researcher who has found an unfamiliar Solana token and needs to understand what they may be missing. Secondary users: experienced analysts validating first impressions; builders investigating token health; hackathon judges who want to test the product without an account or wallet. Global audience; simple English, no assumed crypto expertise.

Jobs to be done:
- When I see a token mentioned online, I want to identify the exact asset and examine its market and on-chain signals.
- When the evidence looks positive, I want someone to test the opposite interpretation.
- When I read a risk assessment, I want the underlying sources and timestamps, not an unsupported score.
- When public quota is exhausted, I want to use my own key or clearly explore a recorded report.

Do not frame inexperienced users as foolish. Foton exposes uncertainty rather than promising certainty.

## 4. First-run experience

1. Landing hero introduces the two investigators and the product promise. Primary CTA **Investigate a token**; secondary CTA **Explore an example**.
2. Token finder accepts an exact Solana mint address or search query. Search returns candidate name, symbol, network and address; never resolve solely by ticker when ambiguous. Make address confirmation explicit. Include preselected real example assets after testing.
3. After confirmation, present the two agents side by side (stack on mobile). Each receives a real evidence-gathering task. Live events show source retrieved, check performed, finding submitted. A progress indicator reflects real stages, not a fabricated percentage.
4. Agents submit independent findings before seeing each other's conclusions. Cross-examination highlights a genuine contradiction or caveat; agents may also agree. A neutral verification stage re-checks evidence.
5. Reveal report: a measured assessment, strongest support, material risks, disputed or unresolved claims, data coverage and source links. No promise of a future return.
6. User may drill into an evidence artifact, copy/export report, rerun a check or change key settings. Follow-up questions are optional, not required for MVP.

## 5. Feature requirements and acceptance

| ID | Priority | Feature | Acceptance condition |
|---|---|---|---|
| F01 | P0 | Token resolution | Valid Solana mint confirmed; invalid addresses and ambiguous results handled without guesswork. |
| F02 | P0 | Live CoinGecko adapter | At least price/market or pool evidence retrieved live for a supported token; values carry source and timestamp. |
| F03 | P0 | Live Solana adapter | At least supply and mint/account inspection retrieved from real RPC; unsupported fields explicitly unknown. |
| F04 | P0 | Guest Gemini mode | Fresh browser can complete a live investigation without key, sign-in or wallet when quota is available. |
| F05 | P0 | Optional BYOK | User-provided Gemini key can run the same workflow with their quota; no persistence/logging by default. |
| F06 | P0 | Two independent agents | Separate prompts, tool permissions, independent reports; meaningful disagreement or explicit agreement. |
| F07 | P0 | Evidence adjudication | Every displayed quantitative claim traces to a valid evidence ID; contradictory/unavailable data not concealed. |
| F08 | P0 | Report artifacts | Findings, source evidence and limitations are readable and inspectable; report can be revisited at least within a session. |
| F09 | P0 | Honest failure states | Timeouts, 429, unavailable plans and model failures produce explicit status and partial result or retry/BYOK choice. |
| F10 | P0 | Installable PWA | HTTPS, manifest, icons, functional SW/app-shell cache; install guidance and offline behavior tested on supported browser. |
| F11 | P0 | Launch-quality identity | Two differentiated avatars, solid brand mark, responsive typography/layout and keyboard/reduced-motion support. |
| F12 | P0 | Submission package | Hosted URL, public repository, setup docs, .env.example, actual demo video and screenshots. |
| F13 | P1 | Recorded investigation | Clearly dated genuine run with source snapshots or allowed derived evidence; no network call passed off as live. |
| F14 | P1 | Export/share | Markdown/JSON report download with evidence references and as-of time; optional share link if safe. |
| F15 | P1 | Cross-examination interaction | Inspect the challenged finding and response side by side; optional one bounded rerun. |
| F16 | P1 | Local saved reports | Save only with user choice; no BYOK keys or private data in storage. Offline read only. |
| F17 | P2 | Comparative investigations | Compare two tokens or changes over time using consistent data methodology. |
| F18 | P2 | Watchlist | Opt-in scheduled monitoring only when infrastructure and quotas permit. |

The P0 list is a target, not permission to fake completion. Cut P1/P2 if the live pipeline or submission is at risk. If an official requirement conflicts with an engineering fallback, fix the requirement before claiming submission readiness.

## 6. Signature feature: evidence cross-examination

An investigation should not be two pre-written opinions. Example illustrative sequence (not a claim about a real asset): Advocate notices high trading volume; Skeptic checks liquidity and finds trading activity may not indicate exit capacity; neutral adjudicator validates what each metric means and says why both can be true. User taps the volume and liquidity cards and inspects exact sources. If provider data is incomplete, mark it unknown. Never manufacture a disagreement or use a flashy adversarial exchange to imply evidence that does not exist.

Proposed artifacts: market snapshot; liquidity profile of covered pools; mint authority status; token-account concentration; a contested finding card; a final evidence dossier. Avoid claim that largest accounts = unique people; see architecture.

## 7. Content and language

Use human, restrained writing. Explain liquidity as available trading depth (not guaranteed ability to sell), concentration as how much supply resides in observed accounts, and mint authority as whether the relevant program permits further minting. Show qualified language for limitations. Avoid "scam detected", "safe to buy", "guaranteed", "truth engine", "we found the next 100x". Agent perspectives are investigative roles, not financial recommendations. Source labels never imply an official partnership beyond the hackathon.

## 8. Non-goals

No trades, swaps, wallet approvals, token launches, custody, financial execution, automated price forecasts, paid-only model use, forced sign-up, fake data, arbitrary numerical safety score or native Android build. No chat-first generic crypto dashboard. No fake user reviews, fabricated benchmark numbers or unsupported novelty claims.

## 9. Success metrics (measure, do not invent)

Release targets proposed: 100% of displayed numerical findings linked to source evidence; zero exposed API keys; clear data gap for every missing critical field; first useful UI event quickly after start; complete live runs under a practical tested timeout; one successful guest run and one successful BYOK run from clean sessions; correct failure handling for 429/invalid key; 360 px mobile usable with no horizontal overflow; reduced-motion experience complete. Record actual elapsed timings, model calls, endpoint successes and failure coverage. No target is a claimed result.

## 10. Competition alignment and references

Official listing: https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/  
Main event: https://superteam.fun/earn/hackathon/long-tail/  
Checked 15 Dec 2026. Build window is Dec 1–15. Tracker cutoff is Dec 16, 00:59 WAT (Dec 15, 23:59 UTC); confirm live countdown immediately. Complimentary Analyst access request window closed Dec 12, 23:59 UTC. Do not depend on obtaining a late premium key. Track listing is global subject to organizer regional rules and payout verification; check the founder's account.

This track values practical utility, meaningful data integration, a working reproducible submission, meaningful Solana use, and clear design/demo. Due-diligence agents are already an organizer example, so our distinctive contribution is independently tasked investigators, cross-examination and verifiable adjudication. No transaction is required for research agents. Enter only this track with Foton; if prior code is reused, document the clearly separate work since Dec 1. The $125K+ headline covers all tracks; AI Agents cash awards are $3,000/$2,000/$1,250 USDC for the top three plus API plans, with API-only prizes for fourth and fifth. Not a guarantee of winning.

Competition submissions and compliance checklist are in `CLAUDE.md`.
