import type { Report } from '@/shared/types';
import { ASSESSMENT_COPY } from '@/shared/types';

function v(e: Report['evidence'][number]) {
  return e.value === null ? 'unavailable' : typeof e.value === 'boolean' ? (e.value ? 'yes' : 'no') : `${e.value}${e.unit ? ' ' + e.unit : ''}`;
}

export function reportToMarkdown(r: Report): string {
  const L: string[] = [];
  L.push(`# Foton report: ${r.token.name ?? 'Token'} ${r.token.symbol ? `(${r.token.symbol})` : ''}`.trim());
  L.push('');
  L.push(`- Mint: \`${r.mint}\` (Solana${r.token.tokenProgram ? `, ${r.token.tokenProgram}` : ''})`);
  L.push(`- Created: ${r.createdAt} · Mode: ${r.mode} · State: ${r.state}`);
  L.push(`- Assessment: **${ASSESSMENT_COPY[r.assessment].label}** (${r.methodologyVersion}) — not a safety guarantee or advice.`);
  if (r.partialReasons.length) L.push(`- Partial because: ${r.partialReasons.join('; ')}`);
  L.push('', '## Reconciliation', '', r.summary, '');
  L.push('## Documented checks', '');
  for (const c of r.checks) L.push(`- [${c.outcome}] ${c.label}: ${c.detail} ${c.evidenceIds.length ? `(${c.evidenceIds.join(', ')})` : ''}`);
  for (const [name, list] of [['Lens (Advocate)', r.advocate], ['Probe (Skeptic)', r.skeptic]] as const) {
    L.push('', `## ${name}`, '');
    if (!list.length) L.push('_No findings in this run._');
    for (const f of list) {
      L.push(`### ${f.title} — ${f.direction}, ${f.confidence}`, '', f.observation, '', f.interpretation, '', `Evidence: ${f.evidenceIds.join(', ')}`);
      if (f.limitations.length) L.push(`Limits: ${f.limitations.join('; ')}`);
      if (f.validation.length) L.push(`Validator: ${f.validation.join('; ')}`);
      L.push('');
    }
  }
  if (r.disputes.length) {
    L.push('## Cross-examination', '');
    for (const d of r.disputes) L.push(`- On ${d.claimId} — ${d.issue}: ${d.challenge} ${d.response ? `Response (${d.responseStance}): ${d.response}` : ''} → **${d.resolution}**: ${d.explanation}`);
    L.push('');
  }
  if (r.unknowns.length) L.push('## Unknown', '', ...r.unknowns.map((u) => `- ${u}`), '');
  L.push('## Evidence ledger', '', '| ID | Metric | Value | Source | Fetched |', '|---|---|---|---|---|');
  for (const e of r.evidence) L.push(`| ${e.id} | ${e.label} | ${v(e)} | [${e.provider}](${e.sourceUrl}) | ${e.fetchedAt} |`);
  L.push('', 'Market and pool data: CoinGecko. On-chain data: Solana JSON-RPC. Research only, not financial advice.');
  return L.join('\n');
}
