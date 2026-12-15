'use client';
import { useCallback, useReducer, useRef } from 'react';
import type { AgentPhase, Check, Dispute, Evidence, Finding, Report, Role, RunEvent, TokenIdentity, ToolName } from '@/shared/types';
import type { AperturePhase } from '@/components/agents/Avatars';
import { keystore } from './keystore';

export type Activity = { id: string; at: string; kind: 'tool' | 'evidence' | 'fail' | 'phase' | 'finding'; text: string; tool?: ToolName; evidenceId?: string };

export type RunState = {
  status: 'idle' | 'starting' | 'running' | 'done' | 'failed' | 'cancelled';
  error?: { code: string; message: string; retryable: boolean };
  runId?: string;
  token?: TokenIdentity;
  keyMode?: 'guest' | 'byok';
  startedAt?: number;
  phase: Record<Role, { phase: AgentPhase; action: string }>;
  arbiter: { phase: AperturePhase; action: string };
  evidence: Record<string, Evidence>;
  byRole: Record<Role | 'arbiter', string[]>;
  activity: Record<Role | 'arbiter', Activity[]>;
  findings: Record<Role, Finding[]>;
  disputes: Dispute[];
  checks: Check[];
  notes: string[];
  report?: Report;
};

const initial: RunState = {
  status: 'idle',
  phase: { advocate: { phase: 'idle', action: 'Ready' }, skeptic: { phase: 'idle', action: 'Ready' } },
  arbiter: { phase: 'idle', action: 'Waiting for both investigators' },
  evidence: {}, byRole: { advocate: [], skeptic: [], arbiter: [] }, activity: { advocate: [], skeptic: [], arbiter: [] },
  findings: { advocate: [], skeptic: [] }, disputes: [], checks: [], notes: [],
};

type Action = { type: 'reset' } | { type: 'starting' } | { type: 'event'; e: RunEvent } | { type: 'error'; code: string; message: string; retryable: boolean } | { type: 'cancelled' } | { type: 'load'; report: Report };

function push(list: Activity[], a: Activity) {
  return [...list, a].slice(-40);
}

function reducer(s: RunState, a: Action): RunState {
  switch (a.type) {
    case 'reset': return initial;
    case 'starting': return { ...initial, status: 'starting', startedAt: Date.now() };
    case 'error': return { ...s, status: 'failed', error: { code: a.code, message: a.message, retryable: a.retryable } };
    case 'cancelled': return { ...s, status: 'cancelled', phase: { advocate: { ...s.phase.advocate, phase: 'cancelled' }, skeptic: { ...s.phase.skeptic, phase: 'cancelled' } } };
    case 'load': {
      const r = a.report;
      const ev: Record<string, Evidence> = {};
      r.evidence.forEach((e) => (ev[e.id] = e));
      return {
        ...initial, status: 'done', report: r, token: r.token, runId: r.runId, keyMode: r.keyMode, evidence: ev,
        findings: { advocate: r.advocate, skeptic: r.skeptic }, disputes: r.disputes, checks: r.checks,
        phase: { advocate: { phase: r.advocate.length ? 'complete' : 'partial', action: 'Findings submitted' }, skeptic: { phase: r.skeptic.length ? 'complete' : 'partial', action: 'Findings submitted' } },
        arbiter: { phase: r.state === 'complete' ? 'complete' : 'partial', action: 'Report ready' },
        byRole: {
          // A saved report keeps no per-agent fetch log, so rebuild each column from that agent's usual tools plus everything its findings cite.
          advocate: r.evidence.filter((e) => ['market_snapshot', 'pool_profile', 'market_history'].includes(e.tool) || r.advocate.some((f) => f.evidenceIds.includes(e.id))).map((e) => e.id),
          skeptic: r.evidence.filter((e) => ['mint_state', 'account_concentration'].includes(e.tool) || r.skeptic.some((f) => f.evidenceIds.includes(e.id))).map((e) => e.id),
          arbiter: [],
        },
      };
    }
    case 'event': {
      const e = a.e;
      const at = e.at;
      switch (e.type) {
        case 'run.started': return { ...s, status: 'running', runId: e.runId, token: e.token, keyMode: e.keyMode };
        case 'agent.phase': return { ...s, phase: { ...s.phase, [e.role]: { phase: e.phase, action: e.action } } };
        case 'arbiter.phase': return { ...s, arbiter: { phase: e.phase, action: e.action } };
        case 'tool.started': return { ...s, activity: { ...s.activity, [e.role]: push(s.activity[e.role], { id: `t${e.seq}`, at, kind: 'tool', text: e.reason, tool: e.tool }) } };
        case 'tool.failed': return { ...s, activity: { ...s.activity, [e.role]: push(s.activity[e.role], { id: `f${e.seq}`, at, kind: 'fail', text: failText(e.error), tool: e.tool }) } };
        case 'evidence.created': {
          const list = s.byRole[e.role].includes(e.evidence.id) ? s.byRole[e.role] : [...s.byRole[e.role], e.evidence.id];
          return { ...s, evidence: { ...s.evidence, [e.evidence.id]: e.evidence }, byRole: { ...s.byRole, [e.role]: list } };
        }
        case 'finding.created': return { ...s, findings: { ...s.findings, [e.finding.role]: [...s.findings[e.finding.role], e.finding] } };
        case 'dispute.created': return { ...s, disputes: [...s.disputes, e.dispute] };
        case 'dispute.updated': return { ...s, disputes: s.disputes.map((d) => (d.id === e.dispute.id ? e.dispute : d)) };
        case 'check.created': return { ...s, checks: [...s.checks.filter((c) => c.id !== e.check.id), e.check] };
        case 'run.partial': return { ...s, notes: [...s.notes, e.reason] };
        case 'report.ready': return { ...s, status: 'done', report: e.report, disputes: e.report.disputes };
        case 'run.failed': return { ...s, status: 'failed', error: { code: e.code, message: e.message, retryable: e.retryable } };
        case 'run.cancelled': return { ...s, status: 'cancelled' };
      }
    }
  }
  return s;
}

function failText(code: string) {
  switch (code) {
    case 'rate_limited': return 'Provider rate limit reached; marked unavailable';
    case 'unsupported_plan': return 'Not available on this data plan or endpoint; marked unknown';
    case 'not_found': return 'Not found for this token; marked unknown';
    case 'timeout': return 'Provider timed out; marked unavailable';
    default: return 'Check failed; marked unavailable';
  }
}

export function useInvestigation() {
  const [state, dispatch] = useReducer(reducer, initial);
  const ctl = useRef<AbortController | null>(null);

  const start = useCallback(async (mint: string) => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    dispatch({ type: 'starting' });
    const key = keystore.get();
    let res: Response;
    try {
      res = await fetch('/api/investigations', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(key ? { mint, geminiKey: key } : { mint }),
        signal: c.signal,
        cache: 'no-store',
      });
    } catch {
      if (c.signal.aborted) return dispatch({ type: 'cancelled' });
      return dispatch({ type: 'error', code: 'network', message: navigator.onLine ? 'Could not reach Foton’s server.' : 'You’re offline.', retryable: true });
    }
    if (!res.ok || !res.body) {
      let j: { code?: string; message?: string } = {};
      try { j = await res.json(); } catch { /* ignore */ }
      return dispatch({ type: 'error', code: j.code ?? `http_${res.status}`, message: j.message ?? 'The investigation could not start.', retryable: res.status === 429 || res.status >= 500 });
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    let lastSeq = 0;
    let terminal = false;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i: number;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (!line) continue;
          try {
            const ev = JSON.parse(line) as RunEvent;
            if (ev.seq <= lastSeq) continue; // dedupe
            lastSeq = ev.seq;
            if (ev.type === 'report.ready' || ev.type === 'run.failed' || ev.type === 'run.cancelled') terminal = true;
            dispatch({ type: 'event', e: ev });
          } catch { /* ignore malformed line */ }
        }
      }
    } catch {
      if (c.signal.aborted) return dispatch({ type: 'cancelled' });
    }
    if (!terminal && !c.signal.aborted) dispatch({ type: 'error', code: 'stream_closed', message: 'The connection closed before the report was ready. Any evidence shown above was real; you can run it again.', retryable: true });
  }, []);

  const cancel = useCallback(() => {
    ctl.current?.abort();
    dispatch({ type: 'cancelled' });
  }, []);

  const load = useCallback((report: Report) => dispatch({ type: 'load', report }), []);
  const reset = useCallback(() => { ctl.current?.abort(); dispatch({ type: 'reset' }); }, []);

  return { state, start, cancel, load, reset };
}
