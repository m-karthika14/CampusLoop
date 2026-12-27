import { describe, expect, it } from 'vitest';

import { REQUEST_STATUSES } from '../constants/request.constants.js';
import { canTransition, nextActionFor, OWED_ACTIONS, roleOf } from '../modules/requests/request.state-machine.js';

const VALID = [
  ['pending', 'approved'],
  ['pending', 'rejected'],
  ['pending', 'cancelled'],
  ['approved', 'handover_pending'],
  ['handover_pending', 'borrowed'],
  ['borrowed', 'return_pending'],
  ['return_pending', 'completed'],
];

describe('request state machine transitions', () => {
  it.each(VALID)('allows %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it('allows nothing else, in any pairing of statuses', () => {
    const allowed = new Set(VALID.map(([from, to]) => `${from}>${to}`));
    for (const from of REQUEST_STATUSES) {
      for (const to of REQUEST_STATUSES) {
        expect(canTransition(from, to), `${from} -> ${to}`).toBe(allowed.has(`${from}>${to}`));
      }
    }
  });

  it('never leaves a terminal state', () => {
    for (const terminal of ['rejected', 'cancelled', 'completed']) {
      for (const to of REQUEST_STATUSES) expect(canTransition(terminal, to)).toBe(false);
    }
  });

  it('does not let a step be skipped', () => {
    expect(canTransition('approved', 'borrowed')).toBe(false);
    expect(canTransition('approved', 'completed')).toBe(false);
    expect(canTransition('borrowed', 'completed')).toBe(false);
    expect(canTransition('pending', 'borrowed')).toBe(false);
  });
});

const request = (overrides = {}) => ({
  status: 'approved',
  borrower: 'b'.repeat(24),
  lender: 'l'.repeat(24),
  handoverConfirmedAt: { borrower: null, lender: null },
  returnConfirmedAt: { borrower: null, lender: null },
  ...overrides,
});

describe('who is who', () => {
  it('tells the borrower from the lender and from a stranger', () => {
    expect(roleOf(request(), 'b'.repeat(24))).toBe('borrower');
    expect(roleOf(request(), 'l'.repeat(24))).toBe('lender');
    expect(roleOf(request(), 's'.repeat(24))).toBeNull();
  });

  it('works whether the participants are ids or populated users', () => {
    const populated = request({ borrower: { _id: 'b'.repeat(24) }, lender: { _id: 'l'.repeat(24) } });
    expect(roleOf(populated, 'b'.repeat(24))).toBe('borrower');
  });
});

describe('what each person can do next', () => {
  it('has nothing for a stranger', () => {
    expect(nextActionFor(request(), null)).toBeNull();
  });

  it('asks the lender to decide a pending request, and the borrower to wait', () => {
    expect(nextActionFor(request({ status: 'pending' }), 'lender')).toBe('decide');
    expect(nextActionFor(request({ status: 'pending' }), 'borrower')).toBe('waiting_decision');
  });

  it('asks both people to confirm the handover until they have', () => {
    expect(nextActionFor(request(), 'borrower')).toBe('confirm_handover');
    expect(nextActionFor(request(), 'lender')).toBe('confirm_handover');
  });

  it('asks only the person who has not yet confirmed the handover', () => {
    const lenderDone = request({ status: 'handover_pending', handoverConfirmedAt: { borrower: null, lender: new Date() } });
    expect(nextActionFor(lenderDone, 'lender')).toBe('waiting_handover');
    expect(nextActionFor(lenderDone, 'borrower')).toBe('confirm_handover');
  });

  it('lets only the borrower start the return, and only the lender confirm it', () => {
    expect(nextActionFor(request({ status: 'borrowed' }), 'borrower')).toBe('initiate_return');
    expect(nextActionFor(request({ status: 'borrowed' }), 'lender')).toBe('on_loan');
    expect(nextActionFor(request({ status: 'return_pending' }), 'lender')).toBe('confirm_return');
    expect(nextActionFor(request({ status: 'return_pending' }), 'borrower')).toBe('waiting_return');
  });

  it('has nothing left to do once a request is finished', () => {
    for (const status of ['completed', 'rejected', 'cancelled']) {
      expect(nextActionFor(request({ status }), 'borrower')).toBeNull();
    }
  });

  it('counts only real confirmations as owed', () => {
    expect(OWED_ACTIONS).toEqual(['confirm_handover', 'confirm_return']);
  });
});
