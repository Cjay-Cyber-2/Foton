# Foton — Design system & launch experience

**Creative direction: Midnight Ember / The Evidence Aperture**  
Version 1.0 · 15 Dec 2026

## 1. Creative mandate

Imagine OpenAI, Anthropic or Apple is about to introduce its next major product. How would it express one memorable idea, reveal the technology, introduce individual capabilities, demonstrate them in action and make the experience feel inevitable? Apply that level of craft to Foton, without copying their logos, layouts, brand identities, product copy or proprietary assets. The result should be an original product, not a clone. Aim for an editorial launch, beautiful restraint, rigorous interactions and small delightful details that are tied to the actual agent workflow.

**Required:** keep the name Foton, two differentiated public personas, the concept of the approved three-form convergence mark, and a solid-color rather than gradient-heavy identity. **Proposed:** all palette shades, fonts, layouts, exact avatars, copy and motion specs below. Claude is free to improve them, with accessibility and consistency maintained. If a more compelling design emerges, choose it consciously and keep the product identity coherent. Do not create decoration at the expense of the investigation.

## 2. Design principles

1. The agents are the product, not a background feature. Give them distinctive silhouettes, behaviors and voices.
2. Evidence is a first-class artifact, not footnotes buried in chat.
3. Quiet by default, expressive at the moments of discovery and resolution.
4. No generic crypto visual language: avoid candlestick wallpaper, coin illustrations, glowing neon grids, 3D robot heads, gavel/scales as primary symbols, excess glass and stock SaaS card mosaics.
5. Trust via observable facts and honest state transitions, not a visually authoritative score.
6. Mobile experience deserves the same craft as desktop.

## 3. Palette — solid colors, selected creative direction

Use Midnight Ember as the proposed primary palette. It is warm and high-contrast against deep navy; unlike standard crypto neon, it feels like an optical instrument. Colors are not evidence polarity; personas must not imply good and evil. Use separate semantic status colors.

| Token | Hex | Role |
|---|---|---|
| `canvas` | #0B1020 | Deep ink background |
| `surface` | #151B2E | Main raised workspace |
| `surface-raised` | #1E263B | Panels and dialogs |
| `border` | #303B54 | Decorative dividers |
| `text` | #F5F1EA | Primary text |
| `text-muted` | #B5BACC | Secondary text |
| `text-subtle` | #A2ABC1 | Labels, sources |
| `accent` | #D89A3D | Ember gold, hero/primary CTA |
| `agent-advocate` | #D89A3D | Warm golden investigator |
| `agent-skeptic` | #C96A50 | Burnt coral investigator |
| `agent-skeptic-text` | #E8A28E | Higher contrast dark-surface text |
| `resolve` | #E5B8AE | Dust rose convergence / report emphasis |
| `on-accent` | #0B1020 | Text on gold CTA |
| `success` | #65D6A0 | Verified operation/status |
| `warning` | #E5A93D | Caution, incomplete coverage |
| `danger` | #F18B8B | Error or risk indicator (with label) |
| `info` | #91B9FF | Neutral information |
| `focus` | #AFCBFF | Keyboard focus ring |
| `light-canvas` | #F5F1EA | Optional light theme |
| `light-surface` | #FFFFFF | Optional light raised surface |
| `light-text` | #182037 | Light-theme primary text |
| `light-muted` | #525B6C | Light-theme secondary text |
| `light-accent-ink` | #855516 | Accessible gold text on pale surfaces |
| `light-skeptic-ink` | #963F2B | Accessible coral text on pale surfaces |

Starting CSS (adjust as needed):

```css
:root {
  color-scheme: dark;
  --bg:#0B1020; --surface:#151B2E; --raised:#1E263B;
  --line:#303B54; --fg:#F5F1EA; --muted:#B5BACC;
  --gold:#D89A3D; --coral:#C96A50; --rose:#E5B8AE;
  --success:#65D6A0; --warning:#E5A93D; --danger:#F18B8B;
  --focus:#AFCBFF; --radius:12px;
}
```

Target WCAG 2.2 AA: 4.5:1 normal text, 3:1 large text and meaningful non-text UI boundaries. Test actual pairs; do not assume all decorative accent shades are accessible text. Decorative low-contrast separators are not sole control boundaries. Keep most surfaces neutral. On dark gold primary CTA, use dark text. Status requires text + symbol, not color alone. No gradient in the master brand mark; optional subtle non-logo lighting must never become the dominant aesthetic.

## 4. Logo and iconography

Retain the concept the founder liked: **three interlocking optical forms surrounding a central aperture/light**. The two outer forms represent the investigators; the third stands for evidence reconciliation, not a third marketed personality. Center = evidence rather than magical certainty. Convert the original glowy mark into a flat, recognizable silhouette.

Proposed construction: start from a 96×96 SVG viewBox. Three asymmetrical petal/lens shapes rotate around a shared center, with deliberately open negative space and a small four-point aperture. Prefer clean filled vector paths, no outlines dependent on thin strokes. Ensure optical balance; do not use an existing AI company's logo, generic triskelion or occult-like ornament. If the design resembles an existing brand, simplify or rework it. Use distinct shapes and negative space in monochrome.

Variants to produce:
- Primary horizontal lockup: mark left, lowercase `foton` custom wordmark right; one solid gold mark or the three flat palette fills.
- Icon only: app icon, favicon, small navigation mark, monochrome dark/light.
- Small-size fallback: simplified central aperture, legible at 16px; test 16/24/32/48/192/512.
- PWA app icon: 192 and 512 px PNG plus maskable icon (safe central 80% diameter), SVG favicon, optional Apple touch icon.
- Brand artwork: source SVG; do not rely on an image-generation service at runtime.

Proposed logo palette gold, coral and dust rose; avoid ™/® or claims of trademark registration. Name is provisional: prior FOTON blockchain uses and similarly pronounced Photon exist. Do not claim globally unique branding.

## 5. Typography, spacing, composition

Proposed fonts: self-host **Space Grotesk** or **Manrope** for the restrained wordmark/hero; **Inter** or **Plus Jakarta Sans** for UI; **IBM Plex Mono** or system monospace for addresses and measured numbers. Prefer one main variable sans plus one monospace; use licensed fonts, subset if possible, system fallback. Avoid loading four families.

| Style | Desktop | Mobile | Details |
|---|---|---|---|
| Launch display | 72/76px | 42/46px | -0.045em tracking, weight 550–650 |
| Section title | 40/46px | 30/36px | -0.025em |
| Workspace title | 28/34px | 24/30px | weight 600 |
| Card title | 18/24px | 17/24px | weight 600 |
| Body | 15–16/24px | 15–16/23px | regular |
| Meta | 12–13/18px | 12–13/18px | readable labels |
| Numeric | 14–24px | same | tabular numbers |

Spacing scale 4, 8, 12, 16, 24, 32, 48, 64, 96. Desktop launch content max-width 1200px; reading columns 65–75 characters; workspace up to 1440px. 12-column layout, 24px gutters on desktop, 16px mobile padding. Borders 1px; radii 8/12/20 for control/panel/hero. Avoid every element becoming a card; use editorial divisions and flat lists.

## 6. The two agent avatars — living artifacts

These are critical proposed product assets. Not random AI portraits or emojis. Build lightweight, reusable animated vector/canvas artifacts that visually express different methods of investigation. They should feel like individual products. Each asset has recognizable static silhouette, a unique motion vocabulary, and a true runtime state mapping. Prefer SVG with CSS/WAAPI or existing motion library; no need for a costly image/3D pipeline.

### The Advocate — proposed visual name: The Lens

- Color: Ember Gold; silhouette: an open set of three concentric lens arcs around a small aperture, asymmetrical but calm.
- Meaning: identifies supporting evidence and explores possibilities, never blindly optimistic.
- Idle: static aperture or very slow breathing, not an endless flashing spinner.
- Gathering: rings extend outward and align with an incoming source marker.
- Finding ready: arcs snap into a clean lens; an evidence artifact emerges beside it.
- Challenged: a narrow segment rotates to inspect the cited evidence, not angry shaking.
- Complete: stable focused aperture and check/label.

### The Skeptic — proposed visual name: The Probe

- Color: Burnt Coral; silhouette: broken octagonal/segmented orbit with offset scanning element and central negative space.
- Meaning: checks fragility and hidden risk; does not assume malicious intent.
- Idle: distinct angular silhouette with quiet movement.
- Gathering: a measured scanning stroke sweeps the shape, linked to real check activity.
- Finding ready: a segment opens into a small evidence artifact.
- Challenged: two segments align/reorient; visual state communicates review, not hostility.
- Complete: stable segmented form and text label.

### Neutral adjudication — The Aperture

Not a third public persona. On report generation, the two motifs converge toward the Foton mark's third form, then settle into a clear static aperture. Use dust rose or bone. This represents verification, not an infallible judgment. On partial report or unresolved issue, show an incomplete arc plus explicit status, never a celebratory completion animation.

### Shared avatar component contract

`AgentAvatar({ role, phase, size, motionEnabled, evidenceCount, ariaLabel })`

Phases: idle, planning, fetching, evaluating, finding_ready, challenging, revising, complete, partial, error, cancelled. Derive from server events; do not animate "thinking" as if exposing internal thought. Display public summaries of steps (e.g., checking pool data) only. No artificial token stream or fabricated progress. Different roles need different geometry, not just recoloring. Keep a static CSS/SVG fallback. Decorative avatars aria-hidden if adjacent label; otherwise label meaningful state. Reduced motion uses immediate transitions. Pause offscreen and when tab hidden. No audio by default.

Sizes: 24px inline, 48px sidebar, 88px investigation, 160–220px launch. At 24px, simplify detail. Optional 3D/interactive Rive if already supported and time permits; only if it adds semantic value.

## 7. Launch page — editorial product reveal

**Scene 1 (hero):** slim wordmark nav, "Meet your investigators" link, Settings/Key link and primary CTA. Big headline: **See what one perspective misses.** Subhead: "Two AI investigators. One evidence-backed report. Built on live Solana and CoinGecko data." Two signature artifacts in a deliberate composition, with a shared light/aperture between them. Start token search in hero or direct CTA. Footnote: no account, wallet or personal API key required to try, subject to shared quota.

**Scene 2 (the problem):** one simple comparison: one asset, two plausible interpretations, one underlying source. No invented market metrics. Use clearly illustrative labels or actual dated example.

**Scene 3 (meet the agents):** separate editorial panels, each hero artifact, short role headline, three concrete investigative abilities, brief sample of actual evidence when available. Avoid a giant wall of features. Use desktop scroll-reveal only if accessible; mobile show content without dependency on animation.

**Scene 4 (cross-examination):** demonstrate the evidence artifact passing from one agent to the other, reveal the disagreement and verified resolution. Prefer a real recorded investigation labeled with date. CTA **Try it live**.

**Scene 5 (why trust the process):** real CoinGecko attribution, Solana integration explanation, transparent sources, limits. Distinguish provider data from Foton interpretation. No claimed affiliation with OpenAI/Apple/Anthropic or fabricated social proof.

**Scene 6 (final CTA):** concise close, repeat search/launch, footer with GitHub, methodology, privacy, source credits. Never force a long scroll before action.

## 8. Investigation workspace

Desktop: top navigation/brand, token identity strip (name, mint, chain, last updated, mode), centered input and status. Main area split into two agent columns; each has avatar, current task, timestamp, finding feed and evidence count. Below: cross-examination track, then consolidated report. Evidence drawer on right when selected (or modal on small screens). On mobile use vertically stacked roles with clear phase labels and sticky compact report navigation if helpful. Never hide a role's findings behind mandatory hover.

- Token resolver: input, accessible search results, exact mint, copy, selection confirmation, invalid/ambiguous states.
- Agent stage: real status chip, artifact, short public action, latest finding. No chat bubble spam; render structured findings.
- Evidence artifact: claim label, exact value/unit, source, observed/fetched timestamp, coverage, expandable explanation, direct source link. Use a small chart only for actual time series.
- Contradiction artifact: statement A, counterpoint B, shared/different evidence, outcome (supported, contested, unresolved). Neutral text rather than red/green winner.
- Report: heading, coverage, assessment band (elevated risk / material risks observed / limited observed risks / insufficient evidence, not guaranteed safe), summary, strongest evidence, risks, unknowns, sources. Display freshness and whether recorded/live.
- Settings: shared/free mode, optional personal Gemini key masked input, test connection button, clear key, consent/privacy notice, quota errors. Never render real keys in HTML logs or example screenshots.
- Empty, loading, offline, rate limited, partial, cancelled, error and success each need a real design state. On 429 show specific recovery options.

## 9. Motion specification

| Motion | Proposed duration | Purpose |
|---|---|---|
| Button feedback | 120–160ms | Interaction confirmation |
| Panel entry | 200–280ms | Spatial orientation |
| Evidence arrival | 280–400ms | New evidence connection |
| Agent state morph | 300–500ms | Explain phase change |
| Report convergence | 650–900ms | Distinguish synthesis from collection |

Use `cubic-bezier(.2,.8,.2,1)` or equivalent for transitions. Honor reduced motion; remove travel, rotation and continuous loops. Motion cannot block interaction. Do not flash, use high-frequency pulses, fake percentages or artificial wait. Keep animation on transforms/opacity and optimize SVG nodes. Test on low-cost Android and desktop; avoid high GPU requirements. Aim for performance rather than blindly chasing a target score.

## 10. Artifact inventory and QA

Suggested `public/brand/`: `foton-mark.svg`, `foton-lockup.svg`, `foton-monochrome.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable.png`, `apple-touch-icon.png`. Suggested `components/agents/`: `AdvocateAvatar`, `SkepticAvatar`, `ResolutionMark`, `AgentStatus`, `EvidenceArtifact`, `DisputeArtifact`. Keep code-generated assets reproducible. Claude may improve names and file paths to match existing architecture. No external assets without appropriate rights.

QA: check 360/390/768/1024/1440 widths, keyboard navigation, focus/contrast, labels, address truncation/copy, zoom to 200%, reduced motion, no unscrollable modal, no horizontal overflow, disabled states understandable, mode/freshness visible. Verify screenshots use real test runs or explicitly labeled illustrative data; no leaked keys. Final delivery: distinctive identity, two memorable interactive artifacts, polished responsive launch and research workspace, not a decorative dashboard.
