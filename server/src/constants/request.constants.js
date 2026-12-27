// Phase 5 (this MVP) only ever reaches pending/approved/rejected/cancelled. The rest of the
// state machine — handover, borrowed, return — is defined here so schema, queries and docs
// agree, even though no endpoint can reach them yet (that is Phase 7).
export const REQUEST_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'handover_pending',
  'borrowed',
  'return_pending',
  'completed',
];

// A request in one of these states reserves the item's dates: Explore, approval and
// Smart Match (Phase 7) must all treat them as blocking, and must use this same list.
export const BLOCKING_REQUEST_STATUSES = ['approved', 'handover_pending', 'borrowed', 'return_pending'];

export const REQUEST_MESSAGE_MAX_LENGTH = 500;
