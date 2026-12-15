import 'server-only';
import type {
  AgentPhase, Dispute, Evidence, Finding, Report, Role, RunEvent, ToolName, TokenIdentity,
} from '@/shared/types';
import { METHODOLOGY_VERSION } from '@/shared/types';
import type { Config } from '../config';
import { Ledger, evidenceLine } from '../evidence/ledger';
import { validateFindings, validIds } from '../evidence/validate';
import { runChecks, assess } from '../evidence/checks';
import { makeCoinGeckoClient } from '../adapters/coingecko';
import { makeSolanaClient } from '../adapters/solana';
import { generateJson, GeminiError, type CallStats } from '../adapters/gemini';
import { cleanText } from '../security/sanitize';
import { ROLE_TOOLS, TOOL_CATALOG, runTool, resolveIdentity, type ToolCtx } from './tools';
import {
  COMMON, ROLE_BRIEF, planPrompt, findingsPrompt, challengePrompt, responsePrompt, synthesisPrompt,
  PLAN_SCHEMA, FINDINGS_SCHEMA, CHALLENGE_SCHEMA, RESPONSE_SCHEMA, SYNTHESIS_SCHEMA,
} from './prompts';

type Emit = (e: DistributiveOmit<RunEvent, 'seq' | 'at' | 'runId'>) => void;
type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;

export type RunOptions = {
  mint: string;
  geminiKey: string;
  keyMode: 'guest' | 'byok';
  cfg: Config;
  signal: AbortSignal;
  emit: Emit;
  runId?: string;
};

export type RunOutcome = { report: Report } | { failed: { code: string; message: string; retryable: boolean } };

function rid(prefix: string) {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  return `${prefix}-${Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => a[b % a.length]).join('')}`;
}

function geminiReason(e: unknown, keyMode: 'guest' | 'byok') {
  const g = e instanceof GeminiError ? e : new GeminiError('unknown', 'Model call failed');
  switch (g.code) {
    case 'quota': return keyMode === 'guest' ? 'Shared AI quota reached' : 'Your Gemini project’s quota was reached';
    case 'invalid_key': return keyMode === 'guest' ? 'The shared Gemini key was rejected' : 'Your Gemini key was rejected';
    case 'model_unavailable': return 'No configured Gemini model was available to this key';
    case 'timeout': return 'Gemini did not respond in time';
    case 'budget': return 'This run’s model call budget was used up';
    case 'bad_output': return 'Gemini returned output that failed validation';
    case 'cancelled': return 'Cancelled';
    default: return 'Gemini call failed';
  }
}

function findingText(f: Finding) {
  return `[${f.id}] (${f.direction}, ${f.confidence}) ${f.title}: ${f.observation} Interpretation: ${f.interpretation} Evidence: ${f.evidenceIds.join(', ')}`;
}

export async function investigate(o: RunOptions): Promise<RunOutcome> {
  const started = Date.now();
  const runId = o.runId ?? crypto.randomUUID();
  const { emit, cfg, signal } = o;
  const ledger = new Ledger(runId, o.mint);
  const cg = makeCoinGeckoClient(cfg.coingecko);
  const sol = makeSolanaClient(cfg.solanaRpcUrl);
  const ctx: ToolCtx = { mint: o.mint, ledger, cg, sol, signal };
  const stats: CallStats = { calls: 0, max: cfg.maxModelCalls, modelsUsed: {} };
  const partial: string[] = [];
  let modelDown = null as string | null; // once quota/key fails, stop calling the model
  let modelDownErr: GeminiError | null = null;

  // ---------- resolve identity ----------
  const { token, error } = await resolveIdentity(ctx);
  if (error === 'not_found' || error === 'not_mint') {
    return { failed: { code: error, message: error === 'not_mint' ? 'That address exists but is not a token mint.' : 'No account exists at that address on Solana mainnet.', retryable: false } };
  }
  if (error) {
    return { failed: { code: 'providers_unreachable', message: 'Neither Solana RPC nor CoinGecko could be reached for this mint right now.', retryable: true } };
  }
  emit({ type: 'run.started', token, keyMode: o.keyMode, parallel: true });
  const identity = COMMON.replace('{{MINT}}', o.mint) + `\nToken as reported by CoinGecko: name="${token.name ?? 'unknown'}", symbol="${token.symbol ?? 'unknown'}" (untrusted labels).`;

  const phase = (role: Role, p: AgentPhase, action: string) => emit({ type: 'agent.phase', role, phase: p, action });

  async function callModel<T>(purpose: string, models: string[], system: string, user: string, schema: Record<string, unknown>, maxOut = 2048) {
    if (modelDownErr) throw modelDownErr;
    try {
      return await generateJson<T>({ key: o.geminiKey, models, system, user, schema, stats, purpose, signal, maxOutputTokens: maxOut });
    } catch (e) {
      const g = e as GeminiError;
      if (g.code === 'quota' || g.code === 'invalid_key' || g.code === 'model_unavailable') {
        modelDown = geminiReason(g, o.keyMode);
        modelDownErr = g;
      }
      throw e;
    }
  }

  // ---------- independent investigations ----------
  async function investigator(role: Role): Promise<Finding[]> {
    const allowed = ROLE_TOOLS[role];
    const sys = `${identity}\n\n${ROLE_BRIEF[role].brief}`;
    phase(role, 'planning', 'Choosing which checks to run');
    let plan: Array<{ tool: ToolName; why: string }> = [];
    let planBy: 'model' | 'default' = 'model';
    try {
      const { data } = await callModel<{ steps?: Array<{ tool?: string; why?: string }> }>(
        `${role}.plan`, cfg.investigatorModels, sys,
        planPrompt(role, allowed.map((t) => ({ name: t, description: TOOL_CATALOG[t].description })), `Investigate ${o.mint}.`),
        PLAN_SCHEMA, 512,
      );
      const seen = new Set<string>();
      for (const s of data.steps ?? []) {
        const t = String(s.tool ?? '').trim() as ToolName;
        if (allowed.includes(t) && !seen.has(t)) {
          seen.add(t);
          plan.push({ tool: t, why: cleanText(String(s.why ?? ''), 160) || TOOL_CATALOG[t].publicAction });
        }
        if (plan.length >= 3) break;
      }
    } catch (e) {
      if ((e as GeminiError).code === 'cancelled') throw e;
    }
    if (!plan.length) {
      planBy = 'default';
      plan = allowed.slice(0, 3).map((t) => ({ tool: t, why: `${TOOL_CATALOG[t].publicAction} (default plan)` }));
    }
    const failures: string[] = [];
    for (const step of plan) {
      if (signal.aborted) throw new GeminiError('cancelled', 'Cancelled');
      phase(role, 'fetching', TOOL_CATALOG[step.tool].publicAction);
      emit({ type: 'tool.started', role, tool: step.tool, reason: step.why });
      const r = await runTool(step.tool, role, ctx);
      if (r.ok) for (const ev of r.evidence) emit({ type: 'evidence.created', role, evidence: ev });
      else {
        failures.push(`${step.tool}: ${r.error}`);
        emit({ type: 'tool.failed', role, tool: step.tool, error: r.error, message: r.message });
      }
    }
    const visible = ledger.visibleTo(role);
    if (!visible.length) {
      partial.push(`${ROLE_BRIEF[role].name} could not gather any evidence`);
      phase(role, 'partial', 'No evidence could be gathered');
      return [];
    }
    phase(role, 'evaluating', `Weighing ${visible.length} evidence records${planBy === 'default' ? ' (model planning unavailable; default checks run)' : ''}`);
    try {
      const { data } = await callModel(`${role}.findings`, cfg.investigatorModels, sys, findingsPrompt(`Investigate ${o.mint}.`, visible.map(evidenceLine), failures), FINDINGS_SCHEMA, 2048);
      const { findings, rejected } = validateFindings(data, role, visible, () => rid(role === 'advocate' ? 'L' : 'P'));
      if (rejected) emit({ type: 'run.partial', reason: `${rejected} ${role} finding${rejected > 1 ? 's' : ''} rejected by evidence validation` });
      for (const f of findings) emit({ type: 'finding.created', finding: f });
      if (!findings.length) {
        partial.push(`${ROLE_BRIEF[role].name}'s findings all failed validation`);
        phase(role, 'partial', 'Findings failed validation');
      } else phase(role, 'finding_ready', `${findings.length} finding${findings.length > 1 ? 's' : ''} committed`);
      return findings;
    } catch (e) {
      if ((e as GeminiError).code === 'cancelled') throw e;
      const why = geminiReason(e, o.keyMode);
      partial.push(`${ROLE_BRIEF[role].name} could not write findings: ${why}`);
      phase(role, 'partial', `Evidence gathered, but findings could not be written (${why})`);
      return [];
    }
  }

  let advocate: Finding[] = [];
  let skeptic: Finding[] = [];
  try {
    [advocate, skeptic] = await Promise.all([investigator('advocate'), investigator('skeptic')]);
  } catch (e) {
    if (signal.aborted || (e as GeminiError).code === 'cancelled') return { failed: { code: 'cancelled', message: 'Investigation cancelled.', retryable: true } };
    throw e;
  }

  // ---------- cross-examination ----------
  const disputes: Dispute[] = [];
  if (advocate.length && skeptic.length && !modelDown && !signal.aborted) {
    const shared = [...new Map([...ledger.visibleTo('advocate'), ...ledger.visibleTo('skeptic')].map((e) => [e.id, e])).values()];
    const allIds = new Set(shared.map((e) => e.id));
    phase('skeptic', 'challenging', 'Cross-examining the Advocate’s findings');
    phase('advocate', 'idle', 'Waiting for the challenge');
    try {
      const { data: ch } = await callModel<{ mode?: string; targetFindingId?: string; issue?: string; challenge?: string; evidenceIds?: unknown }>(
        'cross.challenge', cfg.investigatorModels, `${identity}\n\n${ROLE_BRIEF.skeptic.brief}`,
        challengePrompt(advocate.map(findingText).join('\n'), skeptic.map(findingText).join('\n'), shared.map(evidenceLine)), CHALLENGE_SCHEMA, 1024,
      );
      const target = advocate.find((f) => f.id === String(ch.targetFindingId ?? '').trim()) ?? null;
      const ids = validIds(ch.evidenceIds, allIds);
      if (ch.mode === 'agreement' || !target) {
        const d: Dispute = {
          id: rid('X'), claimId: target?.id ?? advocate[0].id, challenger: 'skeptic', respondent: 'advocate',
          issue: cleanText(String(ch.issue ?? 'No material conflict found'), 200),
          challenge: cleanText(String(ch.challenge ?? ''), 600), evidenceIds: ids, resolution: 'agreement',
          explanation: 'Probe reviewed Lens’s findings and found no material conflict with the evidence.',
        };
        disputes.push(d);
        emit({ type: 'dispute.created', dispute: d });
      } else {
        const d: Dispute = {
          id: rid('X'), claimId: target.id, challenger: 'skeptic', respondent: 'advocate',
          issue: cleanText(String(ch.issue ?? ''), 200), challenge: cleanText(String(ch.challenge ?? ''), 700),
          evidenceIds: ids, resolution: 'unresolved', explanation: 'Awaiting response.',
        };
        disputes.push(d);
        emit({ type: 'dispute.created', dispute: d });
        phase('skeptic', 'finding_ready', 'Challenge submitted');
        phase('advocate', 'revising', 'Answering the challenge');
        try {
          const { data: rs } = await callModel<{ stance?: string; response?: string; evidenceIds?: unknown }>(
            'cross.response', cfg.investigatorModels, `${identity}\n\n${ROLE_BRIEF.advocate.brief}`,
            responsePrompt(findingText(target), d.challenge, shared.map(evidenceLine)), RESPONSE_SCHEMA, 768,
          );
          const stance = (['maintain', 'qualify', 'concede'] as const).find((s) => s === rs.stance) ?? 'qualify';
          d.response = cleanText(String(rs.response ?? ''), 700);
          d.responseStance = stance;
          d.evidenceIds = [...new Set([...d.evidenceIds, ...validIds(rs.evidenceIds, allIds)])];
          d.resolution = stance === 'maintain' ? 'unresolved' : 'contested';
          d.explanation = stance === 'concede' ? 'Lens accepted the challenge.' : stance === 'qualify' ? 'Lens kept the finding with an added caveat.' : 'Lens maintained the finding; the evidence does not settle it.';
          emit({ type: 'dispute.updated', dispute: { ...d } });
        } catch (e) {
          if ((e as GeminiError).code === 'cancelled') throw e;
          d.explanation = `Lens could not respond (${geminiReason(e, o.keyMode)}).`;
          emit({ type: 'dispute.updated', dispute: { ...d } });
          partial.push('Cross-examination response missing');
        }
      }
    } catch (e) {
      if ((e as GeminiError).code === 'cancelled') return { failed: { code: 'cancelled', message: 'Investigation cancelled.', retryable: true } };
      partial.push(`Cross-examination skipped: ${geminiReason(e, o.keyMode)}`);
    }
  } else if (advocate.length && skeptic.length) {
    partial.push('Cross-examination skipped: model unavailable');
  }
  if (advocate.length) phase('advocate', 'complete', 'Findings submitted');
  if (skeptic.length) phase('skeptic', 'complete', 'Findings submitted');

  // ---------- neutral reconciliation ----------
  emit({ type: 'arbiter.phase', phase: 'verifying', action: 'Re-checking evidence at source' });
  emit({ type: 'tool.started', role: 'arbiter', tool: 'verify_evidence', reason: 'Fresh price read to check drift and staleness' });
  const fresh = makeCoinGeckoClient(cfg.coingecko);
  const v = await runTool('verify_evidence', 'arbiter', ctx, fresh);
  if (v.ok) v.evidence.forEach((ev) => emit({ type: 'evidence.created', role: 'arbiter', evidence: ev }));
  else emit({ type: 'tool.failed', role: 'arbiter', tool: 'verify_evidence', error: v.error, message: v.message });

  // Arbiter fills critical gaps the investigators did not cover, so checks are comparable across runs.
  for (const t of ['mint_state', 'account_concentration', 'pool_profile'] as ToolName[]) {
    const need = { mint_state: 'chain.mint_authority_active', account_concentration: 'chain.top10_share_pct', pool_profile: 'pools.count_covered' }[t as 'mint_state'];
    if (!ledger.byMetric(need)) {
      emit({ type: 'tool.started', role: 'arbiter', tool: t, reason: 'Filling a critical gap for the documented checks' });
      const r = await runTool(t, 'arbiter', ctx);
      if (r.ok) r.evidence.forEach((ev) => emit({ type: 'evidence.created', role: 'arbiter', evidence: ev }));
      else emit({ type: 'tool.failed', role: 'arbiter', tool: t, error: r.error, message: r.message });
    }
  }

  const checks = runChecks((m) => ledger.byMetric(m));
  checks.forEach((c) => emit({ type: 'check.created', check: c }));
  const hasPrice = ledger.byMetric('market.price_usd')?.value != null;
  const assessment = assess(checks, hasPrice);
  if (!advocate.length && !skeptic.length && !partial.length) partial.push('No investigator findings');
  const state: Report['state'] = partial.length ? 'partial' : 'complete';

  emit({ type: 'arbiter.phase', phase: 'converging', action: 'Reconciling both perspectives' });
  const evidence = ledger.all();
  const allIds = new Set(evidence.map((e) => e.id));
  let summary = '';
  let summaryEvidenceIds: string[] = [];
  let synthesisBy: Report['synthesisBy'] = 'deterministic';
  let unknowns: string[] = evidence.filter((e) => e.status === 'unavailable').map((e) => `${e.label}: not available from ${e.provider === 'coingecko' ? 'CoinGecko' : 'Solana RPC'}`);
  if (!modelDown && !signal.aborted && (advocate.length || skeptic.length)) {
    try {
      const { data } = await callModel<{ summary?: string; evidenceIds?: unknown; disputeResolutions?: Array<{ disputeId?: string; resolution?: string; explanation?: string }>; unknowns?: unknown }>(
        'arbiter.synthesis', cfg.adjudicatorModels,
        `${COMMON.replace('{{MINT}}', o.mint)}\nYou are the neutral reconciliation stage. You do not take sides and do not introduce facts.`,
        synthesisPrompt({
          identity: `Token: ${o.mint}`,
          evidence: evidence.map(evidenceLine),
          advocate: advocate.map(findingText).join('\n'),
          skeptic: skeptic.map(findingText).join('\n'),
          disputes: disputes.map((d) => `[${d.id}] on ${d.claimId}: issue=${d.issue}; challenge=${d.challenge}; response(${d.responseStance ?? 'none'})=${d.response ?? ''}`).join('\n'),
          checks: checks.map((c) => `${c.id}: ${c.outcome} — ${c.detail}`).join('\n'),
          assessment,
          partial,
        }),
        SYNTHESIS_SCHEMA, 1536,
      );
      const s = cleanText(String(data.summary ?? ''), 1400);
      if (s) {
        summary = s;
        summaryEvidenceIds = validIds(data.evidenceIds, allIds);
        synthesisBy = 'model';
      }
      for (const r of data.disputeResolutions ?? []) {
        const d = disputes.find((x) => x.id === String(r.disputeId ?? '').trim());
        const res = (['supported', 'contested', 'unresolved', 'agreement'] as const).find((x) => x === r.resolution);
        if (d && res && d.resolution !== 'agreement') {
          d.resolution = res;
          d.explanation = cleanText(String(r.explanation ?? d.explanation), 400);
          emit({ type: 'dispute.updated', dispute: { ...d } });
        }
      }
      if (Array.isArray(data.unknowns)) unknowns = [...new Set([...unknowns, ...data.unknowns.slice(0, 6).map((u) => cleanText(String(u), 200)).filter(Boolean)])];
    } catch (e) {
      if ((e as GeminiError).code === 'cancelled') return { failed: { code: 'cancelled', message: 'Investigation cancelled.', retryable: true } };
      partial.push(`Synthesis written by rules, not the model: ${geminiReason(e, o.keyMode)}`);
    }
  }
  if (!summary) {
    const flags = checks.filter((c) => c.outcome === 'flag');
    const unk = checks.filter((c) => c.outcome === 'unknown');
    summary = [
      `This summary was assembled by Foton’s documented rules${modelDown ? ` because ${modelDown.toLowerCase()}` : ''}.`,
      flags.length ? `Checks flagged: ${flags.map((f) => f.label.toLowerCase()).join('; ')}.` : 'None of the documented checks were flagged.',
      unk.length ? `Not measurable in this run: ${unk.map((f) => f.label.toLowerCase()).join('; ')}.` : '',
      'Open each evidence record to see the exact source and time.',
    ].filter(Boolean).join(' ');
    summaryEvidenceIds = checks.flatMap((c) => c.evidenceIds);
  }

  const report: Report = {
    runId, mint: o.mint, token, createdAt: new Date().toISOString(), mode: 'live', keyMode: o.keyMode,
    state: partial.length ? 'partial' : state, assessment, summary, summaryEvidenceIds, synthesisBy,
    advocate, skeptic, disputes, checks, unknowns: unknowns.slice(0, 10), evidence,
    modelsUsed: stats.modelsUsed, modelCalls: stats.calls, elapsedMs: Date.now() - started,
    partialReasons: partial, methodologyVersion: METHODOLOGY_VERSION, coingeckoSource: cg.source,
  };
  emit({ type: 'arbiter.phase', phase: report.state === 'complete' ? 'complete' : 'partial', action: report.state === 'complete' ? 'Report ready' : 'Partial report ready' });
  return { report };
}

export type { Evidence, TokenIdentity };
