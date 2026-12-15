# Foton: image assets to generate

The site already works with code-drawn placeholders. Each asset below drops into a fixed **slot**. As soon as the file is in `public/assets/`, the page swaps it in, in the same box, with no layout shift. You don't need to change any code.

Five assets, in order of impact. **1–3 matter most.** 4 and 5 are optional.

| # | File (exact name) | Size and format | Where it appears | Required? |
|---|---|---|---|---|
| 1 | `public/assets/lens-object.png` | 1024 × 1024, 1:1, transparent PNG | Hero (left), "Lens" scene | Yes |
| 2 | `public/assets/probe-object.png` | 1024 × 1024, 1:1, transparent PNG | Hero (right), "Probe" scene | Yes |
| 3 | `public/assets/aperture-core.png` | 1024 × 1024, 1:1, transparent PNG | Hero (centre), closing scene | Yes |
| 4 | `og-plate.png` (send it back to me) | 1536 × 1024, opaque `#0B1020` | Social share image (after I composite it) | Optional |
| 5 | `public/assets/atmosphere.png` | 1536 × 1024, opaque `#0B1020` | Faint plate behind "Why trust it" | Optional |

The logo itself (`public/brand/*`, `src/shared/brand-paths.json`) is **not** part of this set and stays exactly as it is. None of these images may contain the logo, the word "foton", or any other text.

---

## How to keep the set coherent

Generate all three objects **in the same ChatGPT conversation**. Paste the style bible first, then each object prompt one at a time. If one comes out off-style, say "same lighting, material and camera as the first image" and regenerate.

### Style bible (paste this first, once)

```
I'm making a set of three product renders that must look like one family. Rules for every image in this conversation:

- Subject: one abstract precision-instrument object, centred, facing the camera head-on with a very slight 10° tilt so the depth reads. No floor, no pedestal, no cast shadow on the ground.
- Background: fully TRANSPARENT (alpha) PNG, 1024×1024. Leave about 8% empty margin on every side. The object's outer diameter fills about 84% of the frame.
- Materials: matte ceramic and satin-anodised metal. The colour of each part must read as its exact flat hex colour under neutral light: gold #D89A3D, coral #C96A50, dust rose #E5B8AE, bone #F5F1EA, deep ink navy #0B1020. Very soft bevels on edges. No chrome, no glass reflections, no rainbow or iridescence.
- Lighting: one soft key light from the upper left at 45°, gentle fill from the right, low contrast. Identical in every image. No glow, no bloom, no lens flare, no light rays, no neon, no gradients used as decoration, no sparkles.
- Style: calm, premium, minimal, like an industrial-design studio render of a precision optical part. Not sci-fi, not a robot, not a coin, not crypto imagery, no charts or candlesticks.
- Absolutely no text, letters, numbers, logos or watermarks.
- It must still look right when rotated up to ±30° in 2D, because the website rotates it slightly on scroll.
```

---

### 1. `lens-object.png`: Lens, the advocate (most important)

**Where:** the hero centrepiece (left object, drawn toward the centre as you scroll) and the full-screen "Lens" scene. Shown at up to about 600 px wide.

```
Image 1 of the set: "Lens".

Three separate, open concentric rings, like the focusing rings of a precision lens, each one a thick rounded band in satin gold #D89A3D with soft rounded ends. Each ring is an incomplete arc, not a closed circle: the outer ring covers about 250° of its circle, the middle ring about 205°, and the inner ring about 160°. Their open gaps face different directions, so the silhouette is asymmetric but calm. The rings sit at slightly different depths, like a focus assembly, with a few millimetres of air between them. At the exact centre is a small solid gold disc with a tiny round deep-navy #0B1020 pupil in its middle. Nothing else.

Follow the style bible: transparent background, head-on view with slight tilt, matte and satin materials, soft upper-left light, no text.
```

### 2. `probe-object.png`: Probe, the skeptic

**Where:** the hero (right object) and the full-screen "Probe" scene. It must read as a careful examiner, **not** as a villain. Same scale as Lens.

```
Image 2 of the set: "Probe". Same camera, lighting, materials and scale as image 1.

A broken octagonal orbit: seven straight, thick bar segments in matte coral #C96A50 with rounded ends, arranged as the eight sides of an octagon with one side missing at the lower left. Small gaps separate every segment. Inside the orbit, at the centre, a hollow square frame rotated 45° (a diamond outline) in the same coral. From the centre, a thin bone #F5F1EA needle points toward the upper left and ends in a small bone sphere, like the stylus of a measuring instrument. A short coral bar sits inside the lower-left area. It feels precise and attentive, a scanning instrument, never aggressive. No spikes, no weapons, no eyes.

Follow the style bible: transparent background, head-on view with slight tilt, matte ceramic, soft upper-left light, no text.
```

### 3. `aperture-core.png`: the Aperture, where the evidence meets

**Where:** the centre of the hero, between Lens and Probe, and the closing "Two perspectives. Evidence at the center." scene. It stands for the neutral verification stage, **not** a third character. It must **not** be a version of the logo: no crescents, no interlocking rings.

```
Image 3 of the set: "Aperture". Same camera, lighting and materials as images 1 and 2.

A small precision iris. A thin circular ring housing in matte dust rose #E5B8AE, and inside it a four-point star-shaped opening (like a four-blade camera iris stopped down to a four-pointed star), with long slender points facing up, down, left and right. The star-shaped opening is filled with a soft, flat bone-white #F5F1EA surface, as if lit evenly from behind: no glow halo and no rays. The iris blades around the opening are deep ink navy #0B1020 with a satin finish, so the bone star reads crisply. Compact and quiet. It should look like the place where two instruments' measurements meet.

Follow the style bible: transparent background, head-on, no text, no glow.
```

### 4. `og-plate.png` (optional): background for the social share image

**Where:** the preview card when someone shares the link. A code-drawn version already ships at `public/assets/og-image.png`, so this is purely an upgrade. **Send this one back to me**: I'll composite the real logo and headline on the left, because image models distort lettering.

```
Image 4: a wide 1536×1024 composition on a solid, flat deep-navy #0B1020 background (not transparent, no gradient, no vignette).

Place the three objects from this conversation, the gold Lens, the coral Probe and the rose Aperture iris, in the RIGHT 55% of the frame, vertically centred: Lens on the left, Probe on the right, the small Aperture between them, slightly overlapping both, as if the two instruments are converging on it. Keep identical materials and lighting. Leave the LEFT 45% of the frame completely empty, solid #0B1020, for text I'll add later. No text, no logo.
```

### 5. `atmosphere.png` (optional): plate behind "Why trust it"

**Where:** full-bleed behind the trust section at low visual weight. Text sits on top of it, so it must be very dark and very quiet. If it can't be kept this subtle, skip it: the code-drawn hairline rings are fine.

```
Image 5: a 1536×1024 background plate. Solid deep navy #0B1020 almost everywhere. Very faint, very large concentric circular hairlines centred in the frame, like the engraved rings on the inside of a lens barrel, in a navy only slightly lighter than the background (#1C2336). A fine, barely visible matte grain. Extremely low contrast: any text placed on top must stay perfectly readable. No light beams, no glow, no gradient, no objects, no text.
```

---

## Dropping the files in

1. Save the files with the **exact** names above into `public/assets/` (assets 1, 2, 3 and 5). WebP is optional: if you also add `lens-object.webp` and so on, the site prefers the WebP.
2. Reload. Each slot quietly checks for its file and cross-fades it in. Missing files cost one 404 request and nothing visible.
3. Once the files are confirmed, open `src/components/brand/assets.ts` and change each delivered slot's `status` from `'auto'` to `'ready'`. The image is then server-rendered straight away with no placeholder flash. Use `'off'` to force a placeholder.
4. If ChatGPT won't produce transparency, ask for a solid `#0B1020` background instead. It blends into the page canvas almost perfectly.

The service worker caches these images. If you later replace a file under the same name, bump `VERSION` in `public/sw.js` so returning visitors get the new one.
