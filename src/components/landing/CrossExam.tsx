'use client';
import { useRef, useState } from 'react';
import type { AgentPhase } from '@/shared/types';
import { LensAvatar, ProbeAvatar, ApertureMark, type AperturePhase } from '@/components/agents/Avatars';
import { useScrollProgress, useWide } from './Landing';

/*
 * Illustrative cross-examination. Labelled as such on screen. The evidence IDs
 * use Foton's real ID format but point at nothing; no market figures appear.
 */
type Beat = {
  who: 'lens' | 'probe' | 'aperture';
  tag: string;
  text: string;
  cites: string[];
  lens: AgentPhase;
  probe: AgentPhase;
  ap: AperturePhase;
};

const BEATS: Beat[] = [
  {
    who: 'lens', tag: 'Claim',
    text: 'Trading looks organic. Daily volume is spread across several pools rather than one.',
    cites: ['E-a3k9m'], lens: 'finding_ready', probe: 'idle', ap: 'idle',
  },
  {
    who: 'probe', tag: 'Challenge',
    text: 'Most of that volume sits in one pool with a thin reserve. A few wallets cycling could produce it.',
    cites: ['E-a3k9m', 'E-q7t2w'], lens: 'complete', probe: 'challenging', ap: 'idle',
  },
  {
    who: 'lens', tag: 'Response · qualified',
    text: 'Agreed: concentration in one pool weakens the claim. The activity is real; its breadth is unproven.',
    cites: ['E-q7t2w'], lens: 'revising', probe: 'complete', ap: 'verifying',
  },
  {
    who: 'aperture', tag: 'Resolution',
    text: 'Contested. Volume is verified; breadth is unknown. Recorded as a limitation, not a conclusion.',
    cites: [], lens: 'complete', probe: 'complete', ap: 'complete',
  },
];

const NAME = { lens: 'Lens', probe: 'Probe', aperture: 'Aperture' } as const;

export function CrossExamScene() {
  const ref = useRef<HTMLDivElement>(null);
  const wide = useWide(960);
  const [step, setStep] = useState(BEATS.length - 1);
  const motion = useScrollProgress(ref, 'pin', (p) => {
    const s = Math.min(BEATS.length - 1, Math.floor(p * BEATS.length * 0.999 + 0.0001));
    setStep((cur) => (cur === s ? cur : s));
  });
  const pinned = motion && wide;
  const cur = pinned ? step : BEATS.length - 1;
  const beat = BEATS[cur];

  return (
    <div ref={ref} className={`xs ${pinned ? 'xs-pinned' : ''}`} data-step={cur}>
      <div className="xs-sticky">
        <div className="wrap xs-grid">
          <div className="xs-copy">
            <p className="eyebrow">04 · Cross-examination</p>
            <h2 className="h2 xs-title">Then they question each other.</h2>
            <p className="lede xs-lede">
              Neither investigator sees the other’s work until now. Probe challenges Lens’s strongest claim; Lens must
              hold, qualify or concede, citing evidence. Aperture records the outcome.
            </p>
            <ol className="xs-beats" aria-label="Illustrative cross-examination, four steps">
              {BEATS.map((b, i) => (
                <li key={i} className={`xs-beat xs-${b.who}`} data-on={!pinned || i <= cur ? '' : undefined} data-current={pinned && i === cur ? '' : undefined}>
                  <p className="xs-who mono"><span className="xs-n">{String(i + 1).padStart(2, '0')}</span>{NAME[b.who]} · {b.tag}</p>
                  <p className="xs-text">{b.text}</p>
                  {b.cites.length > 0 && <p className="xs-cites mono">cites {b.cites.join(' · ')}</p>}
                </li>
              ))}
            </ol>
            <p className="xs-label mono">Illustrative exchange · placeholder evidence IDs · not live data</p>
          </div>

          <div className="xs-stage" aria-hidden="true">
            <div className="xs-bench">
              <svg className="xs-wires" viewBox="0 0 100 80" preserveAspectRatio="none">
                <line x1="17" y1="18.2" x2="83" y2="18.2" stroke="var(--line)" strokeWidth="1" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />
                <line x1="17" y1="18.2" x2="50" y2="67.4" stroke="var(--gold)" strokeOpacity=".55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                <line x1="83" y1="18.2" x2="50" y2="67.4" stroke="var(--coral)" strokeOpacity=".7" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="xs-agent xs-agent-l"><LensAvatar phase={beat.lens} size={150} className="xs-av" /><span className="t-gold">Lens</span></div>
              <div className="xs-agent xs-agent-r"><ProbeAvatar phase={beat.probe} size={150} /><span className="t-coral">Probe</span></div>
              <div className="xs-ap"><ApertureMark phase={beat.ap} size={120} /></div>
              <div className="xs-ev mono" data-pos={cur}>
                <span className="xs-ev-id">E-a3k9m</span>
                <span className="xs-ev-l">Volume, 24h</span>
              </div>
            </div>
            <div className="xs-outcomes">
              {(['Supported', 'Contested', 'Unknown'] as const).map((o) => (
                <span key={o} className="xs-out" data-hit={cur === BEATS.length - 1 && o === 'Contested' ? '' : undefined}>{o}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
