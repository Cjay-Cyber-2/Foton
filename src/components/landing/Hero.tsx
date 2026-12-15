'use client';
import { useRef, useState, type CSSProperties } from 'react';
import { BrandImage } from '@/components/brand/BrandImage';
import { LensObject, ProbeObject, ApertureObject } from '@/components/brand/Placeholders';
import type { AperturePhase } from '@/components/agents/Avatars';
import { useScrollProgress } from './Landing';

/**
 * The hero centrepiece: Lens and Probe on an optical bench, drawn together by
 * the page scroll toward the Aperture. Evidence marks travel along each beam.
 * Final (converged) state is the default, so no-JS and reduced motion read the
 * same composition, just without travel.
 */
export function ConvergenceStage() {
  const ref = useRef<HTMLDivElement>(null);
  const [ap, setAp] = useState<AperturePhase>('complete');
  const motion = useScrollProgress(ref, 'center', (p) => {
    const next: AperturePhase = p < 0.45 ? 'verifying' : p < 0.85 ? 'converging' : 'complete';
    setAp((cur) => (cur === next ? cur : next));
  });

  return (
    <div className="conv" ref={ref} data-motion={motion ? 'on' : 'off'}>
      <div className="conv-beam conv-beam-l" aria-hidden="true" />
      <div className="conv-beam conv-beam-r" aria-hidden="true" />
      {[0, 0.28].map((k) => (
        <span key={`l${k}`} className="conv-ev conv-ev-l" style={{ '--k': k } as CSSProperties} aria-hidden="true" />
      ))}
      {[0.1, 0.38].map((k) => (
        <span key={`r${k}`} className="conv-ev conv-ev-r" style={{ '--k': k } as CSSProperties} aria-hidden="true" />
      ))}

      <figure className="conv-obj conv-lens">
        <BrandImage slot="lens-object" priority placeholder={<LensObject phase="planning" />} />
        <figcaption className="conv-cap">
          <span className="conv-name t-gold">Lens</span>
          <span className="conv-role">the advocate · looks for what holds up</span>
        </figcaption>
      </figure>

      <div className="conv-obj conv-ap" aria-hidden="true">
        <BrandImage slot="aperture-core" priority placeholder={<ApertureObject phase={ap} />} />
      </div>

      <figure className="conv-obj conv-probe">
        <BrandImage slot="probe-object" priority placeholder={<ProbeObject phase="evaluating" />} />
        <figcaption className="conv-cap">
          <span className="conv-name t-coral">Probe</span>
          <span className="conv-role">the skeptic · looks for what breaks</span>
        </figcaption>
      </figure>
    </div>
  );
}
