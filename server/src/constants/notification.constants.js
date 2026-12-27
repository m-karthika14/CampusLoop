// Every notification the plan names. Request events are emitted today; the transaction and
// review ones are defined now so the schema and the UI do not change when they arrive.
export const NOTIFICATION_TYPES = [
  'request_received',
  'request_approved',
  'request_rejected',
  'request_cancelled',
  'handover_confirmed',
  'return_initiated',
  'transaction_completed',
  'review_received',
];

export const NOTIFICATION_RESOURCE_TYPES = ['request', 'item', 'review'];
