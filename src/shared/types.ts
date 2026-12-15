// Shared, browser-safe types and schemas for Foton.
// Nothing in this file may import server modules or read secrets.
import { z } from 'zod';

export const METHODOLOGY_VERSION = 'foton-method-1.0';

export type Role = 'advocate' | 'skeptic';
export type Provider = 'coingecko' | 'solana-rpc' | 'derived';
export type EvidenceStatus = 'available' | 'stale' | 'unavailable';

export type Evidence = {
  id: string;
  runId: string;
  mint: string;
  network: 'solana';
  provider: Provider;
  /** Stable metric key, e.g. "market.price_usd" */
  metric: string;
  /** Human label, e.g. "Price (USD)" */
  label: string;
  value: string | boolean | null;
  unit: string;
  sourceUrl: string;
  endpointLabel: string;
  fetchedAt: string;
  observedAt?: string;
  slot?: number;
  commitment?: string;
  window?: string;
  coverage: string;
  caveats: string[];
  status: EvidenceStatus;
  derivedFrom?: string[];
  formula?: string;
  /** Which tool produced this record. */
  tool: ToolName;
  /** Real time series attached to this record, e.g. daily closes [unixSec, value]. */
  series?: Array<[number, number]>;
};

export type ToolName =
  | 'market_snapshot'
  | 'pool_profile'
  | 'market_history'
  | 'mint_state'
  | 'account_concentration'
  | 'verify_evidence';

export type ProviderError =
  | 'unsupported_plan'
  | 'rate_limited'
  | 'timeout'
  | 'not_found'
  | 'invalid_response'
  | 'unknown';

export const Direction = z.enum(['support', 'risk', 'context']);
export const Confidence = z.enum(['supported', 'limited', 'unverified']);

export type Finding = {
  id: string;
  role: Role;
  title: string;
  observation: string;
  interpretation: string;
  evidenceIds: string[];
  direction: z.infer<typeof Direction>;
  limitations: string[];
  confidence: z.infer<typeof Confidence>;
  /** Validation notes added by the server (never by the model). */
  validation: string[];
};

export type Resolution = 'supported' | 'contested' | 'unresolved' | 'agreement';

export type Dispute = {
  id: string;
  claimId: string;
  challenger: Role;
  respondent: Role;
  issue: string;
  challenge: string;
  response?: string;
  responseStance?: 'maintain' | 'qualify' | 'concede';
  evidenceIds: string[];
  resolution: Resolution;
  explanation: string;
};

export type Assessment =
  | 'elevated-observed-risk'
  | 'material-risks-observed'
  | 'limited-observed-risks'
  | 'insufficient-evidence';

export type Check = {
  id: string;
  label: string;
  outcome: 'flag' | 'clear' | 'unknown';
  detail: string;
  evidenceIds: string[];
};

export type TokenIdentity = {
  mint: string;
  name: string | null;
  symbol: string | null;
  imageUrl: string | null;
  decimals: number | null;
  tokenProgram: string | null;
};

export type Report = {
  runId: string;
  mint: string;
  token: TokenIdentity;
  createdAt: string;
  mode: 'live' | 'recorded';
  keyMode: 'guest' | 'byok';
  state: 'complete' | 'partial';
  assessment: Assessment;
  summary: string;
  summaryEvidenceIds: string[];
  synthesisBy: 'model' | 'deterministic';
  advocate: Finding[];
  skeptic: Finding[];
  disputes: Dispute[];
  checks: Check[];
  unknowns: string[];
  evidence: Evidence[];
  modelsUsed: Record<string, string>;
  modelCalls: number;
  elapsedMs: number;
  partialReasons: string[];
  methodologyVersion: string;
  coingeckoSource: 'coingecko-api' | 'geckoterminal-public';
};

export type AgentPhase =
  | 'idle'
  | 'planning'
  | 'fetching'
  | 'evaluating'
  | 'finding_ready'
  | 'challenging'
  | 'revising'
  | 'complete'
  | 'partial'
  | 'error'
  | 'cancelled';

type Base = { seq: number; at: string; runId: string };

export type RunEvent =
  | (Base & { type: 'run.started'; token: TokenIdentity; keyMode: 'guest' | 'byok'; parallel: boolean })
  | (Base & { type: 'agent.phase'; role: Role; phase: AgentPhase; action: string })
  | (Base & { type: 'arbiter.phase'; phase: 'idle' | 'verifying' | 'converging' | 'complete' | 'partial'; action: string })
  | (Base & { type: 'tool.started'; role: Role | 'arbiter'; tool: ToolName; reason: string })
  | (Base & { type: 'evidence.created'; role: Role | 'arbiter'; evidence: Evidence })
  | (Base & { type: 'tool.failed'; role: Role | 'arbiter'; tool: ToolName; error: ProviderError; message: string })
  | (Base & { type: 'finding.created'; finding: Finding })
  | (Base & { type: 'dispute.created'; dispute: Dispute })
  | (Base & { type: 'dispute.updated'; dispute: Dispute })
  | (Base & { type: 'check.created'; check: Check })
  | (Base & { type: 'report.ready'; report: Report })
  | (Base & { type: 'run.partial'; reason: string })
  | (Base & { type: 'run.failed'; code: string; message: string; retryable: boolean })
  | (Base & { type: 'run.cancelled' });

export type RunEventType = RunEvent['type'];

/** Request body for POST /api/investigations */
export const InvestigationRequest = z.object({
  mint: z.string().min(32).max(44),
  geminiKey: z.string().min(20).max(200).optional(),
});

export type TokenCandidate = {
  mint: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  topPoolName: string | null;
  topPoolReserveUsd: string | null;
  source: 'coingecko-search';
};

export const ASSESSMENT_COPY: Record<Assessment, { label: string; blurb: string }> = {
  'elevated-observed-risk': {
    label: 'Elevated observed risk',
    blurb: 'Several independent risk checks were flagged in the evidence Foton could observe.',
  },
  'material-risks-observed': {
    label: 'Material risks observed',
    blurb: 'At least one meaningful risk check was flagged. Read it alongside the supporting evidence.',
  },
  'limited-observed-risks': {
    label: 'Limited observed risks',
    blurb: 'None of the checks Foton ran were flagged. This is not a statement that the token is safe.',
  },
  'insufficient-evidence': {
    label: 'Insufficient evidence',
    blurb: 'Too much critical data was unavailable to form a measured view.',
  },
};
