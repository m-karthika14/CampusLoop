// The whole life of a borrow request (a "transaction" once approved):
//
//   pending -> approved -> handover_pending -> borrowed -> return_pending -> completed
//
// with rejected and cancelled as the two other ways out of `pending`. The two "_pending"
// states mean "one of you has confirmed, the other has not yet": the first confirmation
// moves the request into it, the second moves it on. Nothing may skip a step.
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

/** 'borrower', 'lender', or null for anyone who is not part of the transaction. */
export function roleOf(request, userId) {
  const id = String(userId);
  const ref = (field) => String(request[field]?._id ?? request[field]);
  if (ref('borrower') === id) return 'borrower';
  if (ref('lender') === id) return 'lender';
  return null;
}

const confirmed = (request, step, role) => Boolean(request[step]?.[role]);

/**
 * What this participant can do next, decided on the server so the page never has to guess
 * the rules. `confirm_*`, `initiate_return` and `decide` are things to do; `waiting_*` and
 * `on_loan` mean the next move is the other person's (or simply time passing).
 */
export function nextActionFor(request, role) {
  if (!role) return null;

  switch (request.status) {
    case 'pending':
      return role === 'lender' ? 'decide' : 'waiting_decision';
    case 'approved':
    case 'handover_pending':
      return confirmed(request, 'handoverConfirmedAt', role) ? 'waiting_handover' : 'confirm_handover';
    case 'borrowed':
      return role === 'borrower' ? 'initiate_return' : 'on_loan';
    case 'return_pending':
      return role === 'lender' ? 'confirm_return' : 'waiting_return';
    default:
      return null;
  }
}

/** The confirmations a person still owes right now: handing over, or confirming the item came back. */
export const OWED_ACTIONS = ['confirm_handover', 'confirm_return'];
