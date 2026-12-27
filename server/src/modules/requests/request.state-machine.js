// Phase 7 will add the handover/return transitions below `approved`; only the first three
// rows are reachable by any endpoint today.
const ALLOWED_TRANSITIONS = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: ['handover_pending'],
  handover_pending: ['borrowed'],
  borrowed: ['return_pending'],
  return_pending: ['completed'],
};

export function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] ?? []).includes(to);
}
