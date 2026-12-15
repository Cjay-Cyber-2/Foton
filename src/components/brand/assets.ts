/**
 * Brand image slots. The single source of truth for hero-grade imagery.
 *
 * Every slot renders a code-drawn placeholder (SVG/CSS) today and swaps to a
 * real file from /public/assets the moment one exists. No runtime fs access:
 * the browser simply tries the listed files, in order.
 *
 * status:
 *  - 'auto'  : show the placeholder, then quietly probe `sources` when the slot
 *              nears the viewport and cross-fade the first file that loads.
 *              (A missing file costs one 404 request, nothing visible.)
 *  - 'ready' : the file is in /public/assets. Render <img> straight away
 *              (server-rendered, no placeholder flash). Falls back to the
 *              placeholder if every source fails.
 *  - 'off'   : never request a file; placeholder only.
 *
 * After dropping files in, set the slot to 'ready'. See DESIGN_ASSETS.md.
 */
export type AssetSlot = 'lens-object' | 'probe-object' | 'aperture-core' | 'atmosphere';
export type AssetStatus = 'auto' | 'ready' | 'off';

export type AssetSpec = {
  /** Tried in order. WebP first, PNG as the format ChatGPT exports. */
  sources: string[];
  /** Intrinsic pixel size of the requested file. Sets the slot's aspect ratio. */
  width: number;
  height: number;
  status: AssetStatus;
  /** What the image depicts. Slots are decorative next to visible text, so alt is used only when a caller marks it meaningful. */
  description: string;
};

export const BRAND_ASSETS: Record<AssetSlot, AssetSpec> = {
  'lens-object': {
    sources: ['/assets/lens-object.webp', '/assets/lens-object.png'],
    width: 1024, height: 1024, status: 'ready',
    description: 'Lens, the advocate investigator: three open concentric gold rings around a small aperture.',
  },
  'probe-object': {
    sources: ['/assets/probe-object.webp', '/assets/probe-object.png'],
    width: 1024, height: 1024, status: 'ready',
    description: 'Probe, the skeptic investigator: a broken, segmented coral octagonal orbit with a scanning needle.',
  },
  'aperture-core': {
    sources: ['/assets/aperture-core.webp', '/assets/aperture-core.png'],
    width: 1024, height: 1024, status: 'ready',
    description: 'Aperture, the neutral reconciliation stage: a four-point opening of light where the two forms converge.',
  },
  atmosphere: {
    sources: ['/assets/atmosphere.webp', '/assets/atmosphere.png'],
    width: 1536, height: 1024, status: 'off', // no file shipped yet: 'auto' cost a console 404 on every page load
    description: 'A dark, almost-black optical atmosphere plate used behind the closing scenes.',
  },
};
