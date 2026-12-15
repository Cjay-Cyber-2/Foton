'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { AgentPhase } from '@/shared/types';
import { LensAvatar, ProbeAvatar, ApertureMark, type AperturePhase } from '@/components/agents/Avatars';
import type { AssetSlot } from './assets';

/**
 * Code-drawn stand-ins for the hero objects. They use the same geometry as the
 * living avatars (so the identity is already complete without any image), and
 * add a fine "instrument" ring for scale. Solid colours, hairlines, no gradients.
 */

function usePaused<T extends Element>() {
  const ref = useRef<T | null>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, paused };
}

const C = 200;
const polar = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
};

function Frame({ kind, children, ring }: { kind: string; children: ReactNode; ring: ReactNode }) {
  const { ref, paused } = usePaused<HTMLDivElement>();
  return (
    <div ref={ref} className={`ph ph-${kind}`} data-paused={paused ? '' : undefined}>
      <svg className="ph-ring" viewBox="0 0 400 400" aria-hidden="true">{ring}</svg>
      <div className="ph-core">{children}</div>
    </div>
  );
}

const LENS_TICKS = Array.from({ length: 90 }, (_, i) => {
  const major = i % 9 === 0;
  const [x1, y1] = polar(major ? 174 : 182, i * 4);
  const [x2, y2] = polar(190, i * 4);
  return { x1, y1, x2, y2, major, i };
});

export function LensObject({ phase = 'planning', detail = true }: { phase?: AgentPhase; detail?: boolean }) {
  const [mx, my] = polar(197, -38);
  return (
    <Frame
      kind="lens"
      ring={detail ? (
        <>
          <circle cx={C} cy={C} r={197} fill="none" stroke="var(--line)" strokeWidth={1} />
          <g className="ph-turn">
            {LENS_TICKS.map((t) => (
              <line key={t.i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={t.major ? 'var(--subtle)' : 'var(--line)'} strokeWidth={t.major ? 1.25 : 1} />
            ))}
          </g>
          <circle cx={C} cy={C} r={156} fill="none" stroke="var(--line-soft)" strokeWidth={1} />
          <circle cx={mx} cy={my} r={4} fill="var(--gold)" />
        </>
      ) : null}
    >
      <LensAvatar phase={phase} size={240} />
    </Frame>
  );
}

const OCT = Array.from({ length: 8 }, (_, i) => polar(194, i * 45 + 22.5));

export function ProbeObject({ phase = 'evaluating', detail = true }: { phase?: AgentPhase; detail?: boolean }) {
  return (
    <Frame
      kind="probe"
      ring={detail ? (
        <>
          <polygon points={OCT.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--line)" strokeWidth={1} />
          {OCT.map(([x, y], i) => {
            const [ix, iy] = polar(180, i * 45 + 22.5);
            return <line key={i} x1={ix} y1={iy} x2={x} y2={y} stroke="var(--subtle)" strokeWidth={1.25} />;
          })}
          <circle cx={C} cy={C} r={156} fill="none" stroke="var(--line)" strokeWidth={1} strokeDasharray="1 7" strokeLinecap="round" />
          <g className="ph-scan">
            <line x1={C} y1={C - 160} x2={C} y2={C - 192} stroke="var(--coral)" strokeWidth={1.5} strokeLinecap="round" />
          </g>
        </>
      ) : null}
    >
      <ProbeAvatar phase={phase} size={240} />
    </Frame>
  );
}

export function ApertureObject({ phase = 'complete', detail = true }: { phase?: AperturePhase; detail?: boolean }) {
  return (
    <Frame
      kind="aperture"
      ring={detail ? (
        <>
          <circle cx={C} cy={C} r={196} fill="none" stroke="var(--line)" strokeWidth={1} />
          <circle className="ph-turn-rev" cx={C} cy={C} r={170} fill="none" stroke="var(--rose)" strokeOpacity={0.45} strokeWidth={1} strokeDasharray="2 10" strokeLinecap="round" />
          {[0, 90, 180, 270].map((d) => {
            const [x1, y1] = polar(176, d - 90);
            const [x2, y2] = polar(196, d - 90);
            return <line key={d} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--rose)" strokeWidth={1.5} strokeLinecap="round" />;
          })}
        </>
      ) : null}
    >
      <ApertureMark phase={phase} size={240} />
    </Frame>
  );
}

/** Background plate: enormous, very faint concentric hairlines (the aperture, from far away). */
export function AtmospherePlate() {
  return (
    <svg className="ph-atmo" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {[120, 220, 340, 480, 640, 820].map((r, i) => (
        <circle key={r} cx={800} cy={450} r={r} fill="none" stroke="var(--line-soft)" strokeWidth={1} strokeDasharray={i % 2 ? '2 10' : undefined} />
      ))}
    </svg>
  );
}

export function DefaultPlaceholder({ slot }: { slot: AssetSlot }) {
  switch (slot) {
    case 'lens-object': return <LensObject />;
    case 'probe-object': return <ProbeObject />;
    case 'aperture-core': return <ApertureObject />;
    case 'atmosphere': return <AtmospherePlate />;
    default: return null;
  }
}
