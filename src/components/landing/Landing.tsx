'use client';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TokenFinder } from '@/components/workspace/TokenFinder';
import { useMotionOK } from '@/lib/motion';

/* ------------------------------------------------------------------ */
/* Scroll machinery: transforms/opacity only, no re-render per frame.  */
/* ------------------------------------------------------------------ */

export type ProgressMode =
  /** 0 when the element's centre sits 60% of a viewport below centre, 1 when centred. */
  | 'center'
  /** 0 when the element's top enters the bottom of the viewport, 1 when its bottom leaves the top. */
  | 'through'
  /** For a tall section with a sticky child: 0 at its top, 1 when its end reaches the viewport bottom. */
  | 'pin';

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

function measure(el: HTMLElement, mode: ProgressMode) {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight || 1;
  if (mode === 'center') return clamp01(1 - (r.top + r.height / 2 - vh / 2) / (vh * 0.6));
  if (mode === 'pin') return clamp01(-r.top / Math.max(1, r.height - vh));
  return clamp01((vh - r.top) / (vh + r.height));
}

/**
 * Writes the element's scroll progress into the CSS custom property `--p`
 * (0..1). Listens only while the element is near the viewport. When motion is
 * off it pins `--p` to `rest`, the composed resting state, which each scene
 * also declares as its CSS default, so the page reads correctly without JS.
 */
export function useScrollProgress<T extends HTMLElement>(
  ref: RefObject<T | null>,
  mode: ProgressMode,
  onProgress?: (p: number) => void,
  /** Value used when motion is off (the composed resting state). */
  rest = 1,
) {
  const motion = useMotionOK();
  const cb = useRef(onProgress);
  cb.current = onProgress;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!motion) {
      el.style.setProperty('--p', String(rest));
      cb.current?.(rest);
      return;
    }
    let raf = 0;
    let active = false;
    const tick = () => {
      raf = 0;
      const p = measure(el, mode);
      el.style.setProperty('--p', p.toFixed(4));
      cb.current?.(p);
    };
    const onScroll = () => { if (active && !raf) raf = requestAnimationFrame(tick); };
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) onScroll(); }, { rootMargin: '25% 0px' })
      : null;
    if (io) io.observe(el); else active = true;
    tick();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      io?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
      el.style.removeProperty('--p');
    };
  }, [ref, mode, motion, rest]);
  return motion;
}

/** Element wrapper that exposes --p to its CSS. */
export function ScrollScene({ mode = 'through', rest = 1, className = '', children }: { mode?: ProgressMode; rest?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, mode, undefined, rest);
  return <div ref={ref} className={className}>{children}</div>;
}

/** Fade-up reveals for `.reveal` elements. Content is visible without JS (see globals.css `.js .reveal`). */
export function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
    if (typeof IntersectionObserver === 'undefined') { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

export function RevealRoot({ children }: { children: ReactNode }) {
  useReveal();
  return <>{children}</>;
}

/* ------------------------------------------------------------------ */

export function HeroFinder() {
  const router = useRouter();
  return <TokenFinder compact onConfirm={(mint) => router.push(`/investigate?mint=${encodeURIComponent(mint)}&go=1`)} />;
}

export function StartLink({ className = 'btn btn-primary', children = 'Start an investigation' }: { className?: string; children?: ReactNode }) {
  return <Link className={className} href="/investigate">{children} <span className="arr" aria-hidden="true">→</span></Link>;
}

/** Small client helper: true once mounted and wide enough for pinned scenes. */
export function useWide(min = 900) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(`(min-width: ${min}px)`);
    const f = () => setWide(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [min]);
  return wide;
}
