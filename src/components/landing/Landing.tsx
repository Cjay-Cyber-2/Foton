'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LensAvatar, ProbeAvatar, ApertureMark, type AperturePhase } from '@/components/agents/Avatars';
import { TokenFinder } from '@/components/workspace/TokenFinder';
import type { AgentPhase } from '@/shared/types';

/* ---------- scroll reveal ---------- */
export function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
    if (typeof IntersectionObserver === 'undefined') { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    setR(m.matches);
    const f = () => setR(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return r;
}

/* A demonstration loop of the real phase vocabulary. It is labelled as illustrative. */
const LOOP: { lens: AgentPhase; probe: AgentPhase; ap: AperturePhase; caption: string; ms: number }[] = [
  { lens: 'planning', probe: 'planning', ap: 'idle', caption: 'Each investigator plans its own route through the evidence.', ms: 2400 },
  { lens: 'fetching', probe: 'fetching', ap: 'idle', caption: 'Lens reads markets and pools. Probe reads mint authority and holders.', ms: 2800 },
  { lens: 'evaluating', probe: 'evaluating', ap: 'idle', caption: 'Every figure becomes a numbered evidence item before anyone may cite it.', ms: 2600 },
  { lens: 'revising', probe: 'challenging', ap: 'idle', caption: 'Probe challenges Lens’s strongest claim. Lens must hold, qualify or concede.', ms: 3000 },
  { lens: 'complete', probe: 'complete', ap: 'verifying', caption: 'Aperture re-fetches cited figures and runs fixed checks.', ms: 2600 },
  { lens: 'complete', probe: 'complete', ap: 'converging', caption: 'What is supported, contested and unknown converges into one report.', ms: 3200 },
];

export function HeroStage() {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  const [hover, setHover] = useState<'lens' | 'probe' | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !visible) return;
    const t = setTimeout(() => setI((n) => (n + 1) % LOOP.length), LOOP[i].ms);
    return () => clearTimeout(t);
  }, [i, reduced, visible]);

  const step = reduced ? LOOP[LOOP.length - 1] : LOOP[i];
  const clash = step.probe === 'challenging';
  return (
    <div className={`stage ${clash ? 'clash' : ''} ap-${step.ap}`} ref={ref}>
      <svg className="beams" viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden="true">
        <path className="beam beam-l" d="M90 130 C 190 60, 240 70, 300 130" />
        <path className="beam beam-r" d="M510 130 C 410 200, 360 190, 300 130" />
        <path className="beam beam-x" d="M90 130 C 220 230, 380 230, 510 130" />
      </svg>
      <button
        type="button" className={`stage-agent s-lens ${hover === 'probe' ? 'dim' : ''}`}
        onMouseEnter={() => setHover('lens')} onMouseLeave={() => setHover(null)} onFocus={() => setHover('lens')} onBlur={() => setHover(null)}
        aria-describedby="stage-cap"
      >
        <LensAvatar phase={step.lens} size={128} />
        <span className="stage-name">Lens</span>
        <span className="stage-role">looks for what holds up</span>
      </button>
      <div className="stage-center" aria-hidden="true">
        <ApertureMark phase={step.ap} size={112} />
      </div>
      <button
        type="button" className={`stage-agent s-probe ${hover === 'lens' ? 'dim' : ''}`}
        onMouseEnter={() => setHover('probe')} onMouseLeave={() => setHover(null)} onFocus={() => setHover('probe')} onBlur={() => setHover(null)}
        aria-describedby="stage-cap"
      >
        <ProbeAvatar phase={step.probe} size={128} />
        <span className="stage-name">Probe</span>
        <span className="stage-role">looks for what breaks</span>
      </button>
      <p id="stage-cap" className="stage-cap" aria-live="polite">
        <span className="stage-step mono">{String((reduced ? LOOP.length - 1 : i) + 1).padStart(2, '0')}/{String(LOOP.length).padStart(2, '0')}</span>
        <span key={i}>{hover === 'lens' ? 'Lens builds the strongest evidence-backed case that the token’s market activity is real.' : hover === 'probe' ? 'Probe hunts for control risks, concentration and thin liquidity that the market view can miss.' : step.caption}</span>
      </p>
      <div className="stage-progress" aria-hidden="true">
        {LOOP.map((_, k) => <span key={k} className={k <= i || reduced ? 'on' : ''} />)}
      </div>
    </div>
  );
}

export function HeroFinder() {
  const router = useRouter();
  return <TokenFinder compact onConfirm={(mint) => router.push(`/investigate?mint=${encodeURIComponent(mint)}&go=1`)} />;
}

/* Illustrative cross-examination, clearly labelled. Numbers are placeholders, not data. */
const XSTEPS = [
  { who: 'lens', tag: 'Claim', text: 'Trading activity looks organic: daily volume is spread across several independent pools rather than one.', cite: 'E-·····' },
  { who: 'probe', tag: 'Challenge', text: 'Most of that volume sits in one pool with thin reserves. Turnover that high on a small pool can come from a few wallets cycling.', cite: 'E-·····' },
  { who: 'lens', tag: 'Response · Qualified', text: 'Agreed that concentration in one pool weakens the claim. Activity is real but its breadth is unproven.', cite: 'E-·····' },
  { who: 'ap', tag: 'Aperture', text: 'Contested. Volume is verified; whether it is broad is unknown. Recorded as a limitation, not a conclusion.', cite: '' },
] as const;

export function CrossExamDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [n, setN] = useState(0);
  const reduced = useReducedMotion();
  function play() {
    if (timer.current) clearInterval(timer.current);
    setN(0);
    timer.current = setInterval(() => setN((k) => {
      if (k + 1 >= XSTEPS.length && timer.current) { clearInterval(timer.current); timer.current = null; }
      return Math.min(k + 1, XSTEPS.length);
    }), 1100);
  }
  useEffect(() => {
    if (reduced) { setN(XSTEPS.length); return; }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setN(XSTEPS.length); return; }
    let started = false;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) { started = true; play(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => { io.disconnect(); if (timer.current) clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);
  return (
    <div className="xdemo" ref={ref}>
      <p className="xdemo-label mono">Illustrative exchange · placeholder IDs · not live data</p>
      <ol className="xdemo-list">
        {XSTEPS.map((s, k) => (
          <li key={k} className={`xmsg ${s.who} ${k < n ? 'shown' : ''}`} aria-hidden={k >= n}>
            <span className="xmsg-who">{s.who === 'lens' ? <LensAvatar size={36} phase={k < n ? 'complete' : 'idle'} /> : s.who === 'probe' ? <ProbeAvatar size={36} phase={k < n ? 'challenging' : 'idle'} /> : <ApertureMark size={36} phase="complete" />}</span>
            <div className="xmsg-body">
              <p className="xmsg-tag mono">{s.who === 'lens' ? 'Lens' : s.who === 'probe' ? 'Probe' : 'Aperture'} · {s.tag}</p>
              <p className="xmsg-text">{s.text}</p>
              {s.cite && <span className="xmsg-cite mono">{s.cite}</span>}
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-quiet btn-sm" onClick={() => (reduced ? setN(XSTEPS.length) : play())} disabled={n < XSTEPS.length}>Replay</button>
    </div>
  );
}

export function RevealRoot({ children }: { children: React.ReactNode }) {
  useReveal();
  return <>{children}</>;
}

export function StartLink({ className = 'btn btn-primary' }: { className?: string }) {
  return <Link className={className} href="/investigate">Start an investigation</Link>;
}
