'use client';
import { useEffect, useRef, useState } from 'react';
import type { AgentPhase } from '@/shared/types';
import brand from '@/shared/brand-paths.json';

type Props = { phase?: AgentPhase; size?: number; label?: string; className?: string; evidenceCount?: number };

/** Pause CSS animation while the avatar is off-screen. */
function useOnScreen<T extends Element>() {
  const ref = useRef<T | null>(null);
  const [on, setOn] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, on };
}

const C = 60;
function arc(r: number, deg: number) {
  const circ = 2 * Math.PI * r;
  return { r, dash: `${((circ * deg) / 360).toFixed(2)} ${circ.toFixed(2)}` };
}

const PHASE_WORD: Record<AgentPhase, string> = {
  idle: 'idle', planning: 'planning', fetching: 'gathering evidence', evaluating: 'evaluating evidence',
  finding_ready: 'finding ready', challenging: 'cross-examining', revising: 'reviewing a challenge',
  complete: 'complete', partial: 'partial', error: 'error', cancelled: 'cancelled',
};

/**
 * Lens — the Advocate. Three open, concentric lens arcs around an aperture.
 * Motion vocabulary: rotation and alignment (focusing).
 */
export function LensAvatar({ phase = 'idle', size = 88, label, className = '', evidenceCount }: Props) {
  const { ref, on } = useOnScreen<SVGSVGElement>();
  const rings = [arc(48, 250), arc(36, 205), arc(24, 160)];
  return (
    <svg
      ref={ref}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`avatar lens ${className}`}
      data-phase={phase}
      data-paused={on ? undefined : ''}
      data-small={size < 40 ? '' : undefined}
      role={label ? 'img' : undefined}
      aria-label={label ? `${label}: ${PHASE_WORD[phase]}` : undefined}
      aria-hidden={label ? undefined : true}
    >
      <g className="lens-rings">
        {rings.map((r, i) => (
          <g key={i} className={`ring ring-${i}`}>
            <circle cx={C} cy={C} r={r.r} fill="none" stroke="var(--gold)" strokeWidth={size < 40 ? 10 : 7} strokeLinecap="round" strokeDasharray={r.dash} />
          </g>
        ))}
      </g>
      <g className="lens-marker">
        <circle cx={C + 48} cy={C} r={5} fill="var(--fg)" />
      </g>
      <circle className="lens-core" cx={C} cy={C} r={8} fill="var(--gold)" />
      <circle className="lens-pupil" cx={C} cy={C} r={3.2} fill="var(--bg)" />
      {typeof evidenceCount === 'number' && evidenceCount > 0 && size >= 64 ? (
        <g className="badge"><circle cx={102} cy={18} r={13} fill="var(--raised)" stroke="var(--gold)" strokeWidth={2} /><text x={102} y={22.5} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--fg)" fontFamily="var(--font-mono)">{evidenceCount}</text></g>
      ) : null}
    </svg>
  );
}

/**
 * Probe — the Skeptic. A broken, segmented octagonal orbit with an offset
 * scanning needle and a hollow diamond at its centre.
 * Motion vocabulary: sweeping scans and segments opening/realigning.
 */
export function ProbeAvatar({ phase = 'idle', size = 88, label, className = '', evidenceCount }: Props) {
  const { ref, on } = useOnScreen<SVGSVGElement>();
  const R = 47;
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = ((i * 45 - 112.5) * Math.PI) / 180;
    return [C + R * Math.cos(a), C + R * Math.sin(a)] as const;
  });
  const segs = pts.map((p, i) => {
    const q = pts[(i + 1) % 8];
    // shorten each edge a little so segments read as separate
    const k = 0.13;
    return { x1: p[0] + (q[0] - p[0]) * k, y1: p[1] + (q[1] - p[1]) * k, x2: q[0] - (q[0] - p[0]) * k, y2: q[1] - (q[1] - p[1]) * k, i };
  });
  return (
    <svg
      ref={ref}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`avatar probe ${className}`}
      data-phase={phase}
      data-paused={on ? undefined : ''}
      role={label ? 'img' : undefined}
      aria-label={label ? `${label}: ${PHASE_WORD[phase]}` : undefined}
      aria-hidden={label ? undefined : true}
    >
      <g className="probe-orbit">
        {segs.map((s) =>
          s.i === 5 ? null : (
            <line key={s.i} className={`seg seg-${s.i}`} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="var(--coral)" strokeWidth={size < 40 ? 10 : 7} strokeLinecap="round" />
          ),
        )}
      </g>
      <g className="probe-sweep">
        <line x1={C} y1={C} x2={C} y2={C - 36} stroke="var(--coral-text)" strokeWidth={2.5} strokeLinecap="round" />
        <circle cx={C} cy={C - 36} r={3.6} fill="var(--fg)" />
      </g>
      <g className="probe-needle">
        <rect x={C - 30} y={C + 10} width={18} height={6} rx={3} fill="var(--coral)" />
      </g>
      <rect className="probe-core" x={C - 9} y={C - 9} width={18} height={18} rx={2} fill="none" stroke="var(--coral)" strokeWidth={5} transform={`rotate(45 ${C} ${C})`} />
      {typeof evidenceCount === 'number' && evidenceCount > 0 && size >= 64 ? (
        <g className="badge"><circle cx={102} cy={18} r={13} fill="var(--raised)" stroke="var(--coral)" strokeWidth={2} /><text x={102} y={22.5} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--fg)" fontFamily="var(--font-mono)">{evidenceCount}</text></g>
      ) : null}
    </svg>
  );
}

export type AperturePhase = 'idle' | 'verifying' | 'converging' | 'complete' | 'partial';

/**
 * Aperture — neutral reconciliation, not a persona. The two investigators'
 * forms (gold, coral) and the evidence form (rose) converge into the Foton mark.
 */
export function ApertureMark({ phase = 'complete', size = 96, label }: { phase?: AperturePhase; size?: number; label?: string }) {
  return (
    <svg
      viewBox={brand.viewBox}
      width={size}
      height={size}
      className="aperture"
      data-phase={phase}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {brand.crescents.map((d, i) => (
        <path key={i} className={`cres cres-${i}`} d={d} fillRule="evenodd" fill={brand.fills[i]} stroke="var(--bg)" strokeWidth={1.6} paintOrder="stroke" />
      ))}
      <path className="ap-star" d={brand.aperture} fill={brand.bone} />
    </svg>
  );
}

/** Static brand mark (no motion). */
export function Mark({ size = 28, mono = false }: { size?: number; mono?: boolean }) {
  return (
    <svg viewBox={brand.viewBox} width={size} height={size} aria-hidden="true">
      {brand.crescents.map((d, i) => (
        <path key={i} d={d} fillRule="evenodd" fill={mono ? 'currentColor' : brand.fills[i]} stroke="var(--bg)" strokeWidth={1.6} paintOrder="stroke" />
      ))}
      <path d={brand.aperture} fill={mono ? 'currentColor' : brand.bone} />
    </svg>
  );
}

export function phaseWord(p: AgentPhase) {
  return PHASE_WORD[p];
}
