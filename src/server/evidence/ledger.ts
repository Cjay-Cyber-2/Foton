import type { Evidence, Role } from '@/shared/types';

export type EvidenceInput = Omit<Evidence, 'id' | 'runId' | 'mint' | 'network' | 'caveats' | 'status'> & {
  caveats?: string[];
  status?: Evidence['status'];
};

function rid(len = 5) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/**
 * Immutable, append-only evidence ledger for one run.
 * IDs are generated here, never by a model.
 */
export class Ledger {
  private records = new Map<string, Readonly<Evidence>>();
  private owners = new Map<string, Set<Role | 'arbiter'>>();

  constructor(
    public readonly runId: string,
    public readonly mint: string,
    private onAdd?: (e: Evidence, by: Role | 'arbiter') => void,
  ) {}

  add(input: EvidenceInput, by: Role | 'arbiter'): Evidence {
    let id = `E-${rid()}`;
    while (this.records.has(id)) id = `E-${rid()}`;
    const rec: Evidence = Object.freeze({
      ...input,
      id,
      runId: this.runId,
      mint: this.mint,
      network: 'solana' as const,
      caveats: [...(input.caveats ?? [])],
      status: input.status ?? (input.value === null ? 'unavailable' : 'available'),
    });
    this.records.set(id, rec);
    this.grant(id, by);
    this.onAdd?.(rec, by);
    return rec;
  }

  /** Let a second role see an existing record (shared tool output) without duplicating it. */
  grant(id: string, role: Role | 'arbiter') {
    if (!this.owners.has(id)) this.owners.set(id, new Set());
    this.owners.get(id)!.add(role);
  }

  get(id: string) {
    return this.records.get(id);
  }

  has(id: string) {
    return this.records.has(id);
  }

  visibleTo(role: Role | 'arbiter'): Evidence[] {
    if (role === 'arbiter') return this.all();
    return this.all().filter((e) => this.owners.get(e.id)?.has(role));
  }

  byMetric(metric: string): Evidence | undefined {
    // newest record for the metric
    return this.all().filter((e) => e.metric === metric).at(-1);
  }

  all(): Evidence[] {
    return [...this.records.values()];
  }
}

/** Compact, model-readable rendering. Values come straight from the record. */
export function evidenceLine(e: Evidence): string {
  const v = e.value === null ? 'UNAVAILABLE' : typeof e.value === 'boolean' ? (e.value ? 'yes' : 'no') : e.value;
  const bits = [`[${e.id}] ${e.label}: ${v}${e.unit && e.value !== null && typeof e.value !== 'boolean' ? ' ' + e.unit : ''}`];
  if (e.window) bits.push(`window=${e.window}`);
  bits.push(`source=${e.provider}`);
  if (e.status !== 'available') bits.push(`status=${e.status}`);
  if (e.caveats.length) bits.push(`caveats: ${e.caveats.join('; ')}`);
  return bits.join(' | ');
}
