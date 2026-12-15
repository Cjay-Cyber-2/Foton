'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BRAND_ASSETS, type AssetSlot } from './assets';
import { DefaultPlaceholder } from './Placeholders';

/* One probe per slot per page load, shared by every instance of that slot. */
const probes = new Map<AssetSlot, Promise<string | null>>();

function probe(slot: AssetSlot): Promise<string | null> {
  const hit = probes.get(slot);
  if (hit) return hit;
  const p = new Promise<string | null>((resolve) => {
    const list = BRAND_ASSETS[slot].sources;
    const next = (i: number) => {
      if (i >= list.length) return resolve(null);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(list[i]);
      img.onerror = () => next(i + 1);
      img.src = list[i];
    };
    next(0);
  });
  probes.set(slot, p);
  return p;
}

type Props = {
  slot: AssetSlot;
  /** Code-drawn stand-in. Defaults to the slot's own placeholder. */
  placeholder?: ReactNode;
  /** 'box' keeps the slot's aspect ratio (no layout shift). 'fill' covers its positioned parent (backgrounds). */
  fit?: 'box' | 'fill';
  /** Load eagerly (above the fold). */
  priority?: boolean;
  /** Set only if the image carries meaning not present in nearby text. */
  alt?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * <BrandImage slot="lens-object" /> renders /public/assets/lens-object.(webp|png)
 * when present, otherwise the code-drawn placeholder. Same box either way.
 */
export function BrandImage({ slot, placeholder, fit = 'box', priority = false, alt, className = '', style }: Props) {
  const spec = BRAND_ASSETS[slot];
  const ref = useRef<HTMLDivElement>(null);
  // 'ready' slots render the first source on the server; 'auto' slots discover it on the client.
  const [src, setSrc] = useState<string | null>(spec.status === 'ready' ? spec.sources[0] : null);
  const [srcIdx, setSrcIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(spec.status === 'off');
  const imgRef = useRef<HTMLImageElement>(null);

  // An image can finish loading before hydration attaches onLoad: catch that case.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) setLoaded(true);
  }, [src]);

  useEffect(() => {
    if (spec.status !== 'auto') return;
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const go = () => probe(slot).then((s) => { if (!alive) return; if (s) setSrc(s); else setFailed(true); });
    if (priority || typeof IntersectionObserver === 'undefined') { go(); return () => { alive = false; }; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => { alive = false; io.disconnect(); };
  }, [slot, spec.status, priority]);

  const showImg = !!src && !failed;
  const meaningful = typeof alt === 'string' && alt.length > 0;

  return (
    <div
      ref={ref}
      className={`bimg bimg-${fit} ${className}`}
      data-slot={slot}
      data-loaded={showImg && loaded ? '' : undefined}
      style={fit === 'box' ? { aspectRatio: `${spec.width} / ${spec.height}`, ...style } : style}
      role={meaningful ? 'img' : undefined}
      aria-label={meaningful ? alt : undefined}
      aria-hidden={meaningful ? undefined : true}
    >
      {!(showImg && loaded) && <div className="bimg-ph">{placeholder ?? <DefaultPlaceholder slot={slot} />}</div>}
      {showImg && (
        <img
          ref={imgRef}
          className="bimg-img"
          src={src}
          alt=""
          width={spec.width}
          height={spec.height}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          onLoad={() => setLoaded(true)}
          onError={() => {
            // try the next listed format, then give up and keep the placeholder
            const n = srcIdx + 1;
            if (n < spec.sources.length && spec.status === 'ready') { setSrcIdx(n); setSrc(spec.sources[n]); }
            else setFailed(true);
          }}
        />
      )}
    </div>
  );
}
