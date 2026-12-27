// The full life of a request. See modules/requests/request.state-machine.js for who may
// move it between these, and in what order.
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
// Smart Match must all treat them as blocking, and must use this same list.
export const BLOCKING_REQUEST_STATUSES = ['approved', 'handover_pending', 'borrowed', 'return_pending'];

export const REQUEST_MESSAGE_MAX_LENGTH = 500;
