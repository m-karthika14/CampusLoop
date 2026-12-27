import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { BorrowRequest } from '../models/BorrowRequest.model.js';
import { Notification } from '../models/Notification.model.js';
import {
  approvedRequest,
  completedLoan,
  confirmReturn,
  dayISO,
  handover,
  HEADERS,
  newListing,
  newStudent,
  startReturn,
  statusOf,
} from './helpers.js';
import { startTestApp } from './setup.js';

const notificationCount = (type, requestId) => Notification.countDocuments({ type, resourceId: requestId });

describe('handover and return', () => {
  let testApp;
  let lender;
  let borrower;
  let stranger;

  beforeAll(async () => {
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  async function setUp() {
    lender = await newStudent(testApp, { name: 'Lena Lender' });
    borrower = await newStudent(testApp, { name: 'Bo Borrower' });
    stranger = await newStudent(testApp, { name: 'Sam Stranger' });
    const item = await newListing(lender);
    return { item, id: await approvedRequest(lender, borrower, item.id) };
  }

  describe('access', () => {
    it('requires a session and the CSRF header on all three actions', async () => {
      const { id } = await setUp();
      for (const step of ['handover-confirmations', 'return-initiation', 'return-confirmations']) {
        expect((await request(testApp.app).post(`/api/v1/requests/${id}/${step}`).set(HEADERS)).status).toBe(401);
        expect((await borrower.agent.post(`/api/v1/requests/${id}/${step}`)).status).toBe(403);
      }
    });

    it('treats anyone outside the transaction as if it does not exist', async () => {
      const { id } = await setUp();
      for (const act of [handover, startReturn, confirmReturn]) {
        expect((await act(stranger, id)).status).toBe(404);
      }
      expect((await handover(stranger, 'not-an-id')).status).toBe(404);
      expect((await handover(stranger, '000000000000000000000000')).status).toBe(404);
      // And it changed nothing.
      expect((await BorrowRequest.findById(id)).status).toBe('approved');
    });
  });

  describe('handover', () => {
    it('cannot be confirmed before approval, or for a request that was turned down', async () => {
      const lenderA = await newStudent(testApp);
      const borrowerA = await newStudent(testApp);
      const item = await newListing(lenderA);

      const pending = (
        await borrowerA.agent.post('/api/v1/requests').set(HEADERS).send({ itemId: item.id, startDate: dayISO(10), endDate: dayISO(12) })
      ).body.data.request.id;
      expect((await handover(borrowerA, pending)).status).toBe(409);
      expect((await handover(lenderA, pending)).status).toBe(409);

      await lenderA.agent.patch(`/api/v1/requests/${pending}/decision`).set(HEADERS).send({ decision: 'rejected' });
      expect((await handover(borrowerA, pending)).status).toBe(409);

      const cancelled = (
        await borrowerA.agent.post('/api/v1/requests').set(HEADERS).send({ itemId: item.id, startDate: dayISO(20), endDate: dayISO(22) })
      ).body.data.request.id;
      await borrowerA.agent.post(`/api/v1/requests/${cancelled}/cancel`).set(HEADERS);
      expect((await handover(lenderA, cancelled)).status).toBe(409);
    });

    it('needs both people: the first confirmation only waits for the other', async () => {
      const { id } = await setUp();

      const first = await handover(lender, id);
      expect(first.status).toBe(200);
      expect(statusOf(first)).toBe('handover_pending');
      expect(first.body.data.request.handover.lenderConfirmedAt).not.toBeNull();
      expect(first.body.data.request.handover.borrowerConfirmedAt).toBeNull();
      expect(first.body.data.request.nextAction).toBe('waiting_handover');
      expect(await notificationCount('handover_confirmed', id)).toBe(0);

      const second = await handover(borrower, id);
      expect(statusOf(second)).toBe('borrowed');
      expect(second.body.data.request.handover.borrowerConfirmedAt).not.toBeNull();
    });

    it('works whichever person confirms first', async () => {
      const { id } = await setUp();
      expect(statusOf(await handover(borrower, id))).toBe('handover_pending');
      expect(statusOf(await handover(lender, id))).toBe('borrowed');
    });

    it('is safe to repeat: same state, no second event, nothing corrupted', async () => {
      const { id } = await setUp();
      await handover(lender, id);
      const again = await handover(lender, id);
      const thrice = await handover(lender, id);

      expect(again.status).toBe(200);
      expect(statusOf(again)).toBe('handover_pending');
      expect(statusOf(thrice)).toBe('handover_pending');

      await handover(borrower, id);
      // Both repeating after the step is complete changes nothing and tells nobody twice.
      expect(statusOf(await handover(lender, id))).toBe('borrowed');
      expect(statusOf(await handover(borrower, id))).toBe('borrowed');
      expect(await notificationCount('handover_confirmed', id)).toBe(2);
    });

    it('tells both people once the handover is complete', async () => {
      const { id } = await setUp();
      await handover(lender, id);
      await handover(borrower, id);

      const notes = await Notification.find({ type: 'handover_confirmed', resourceId: id });
      expect(notes.map((note) => String(note.recipient)).sort()).toEqual([lender.id, borrower.id].sort());
      expect(notes.find((note) => String(note.recipient) === lender.id).message).toContain('to Bo Borrower');
      expect(notes.find((note) => String(note.recipient) === borrower.id).message).toContain('from Lena Lender');
    });

    it('survives both people confirming at the very same moment', async () => {
      const { id } = await setUp();
      const [a, b] = await Promise.all([handover(lender, id), handover(borrower, id)]);

      expect([a.status, b.status]).toEqual([200, 200]);
      const stored = await BorrowRequest.findById(id);
      expect(stored.status).toBe('borrowed');
      expect(stored.handoverConfirmedAt.lender).not.toBeNull();
      expect(stored.handoverConfirmedAt.borrower).not.toBeNull();
      expect(await notificationCount('handover_confirmed', id)).toBe(2);
    });
  });

  describe('return', () => {
    async function onLoan() {
      const context = await setUp();
      await handover(lender, context.id);
      await handover(borrower, context.id);
      return context;
    }

    it('cannot start before the handover is complete', async () => {
      const { id } = await setUp();
      expect((await startReturn(borrower, id)).status).toBe(409);
      expect((await confirmReturn(lender, id)).status).toBe(409);

      await handover(lender, id);
      expect((await startReturn(borrower, id)).status).toBe(409);
      expect((await confirmReturn(lender, id)).status).toBe(409);
      expect((await BorrowRequest.findById(id)).status).toBe('handover_pending');
    });

    it('can only be started by the borrower', async () => {
      const { id } = await onLoan();
      const response = await startReturn(lender, id);

      expect(response.status).toBe(403);
      expect((await BorrowRequest.findById(id)).status).toBe('borrowed');
    });

    it('moves to return_pending when the borrower starts it, and tells the lender', async () => {
      const { id } = await onLoan();
      const response = await startReturn(borrower, id);

      expect(statusOf(response)).toBe('return_pending');
      expect(response.body.data.request.return.borrowerConfirmedAt).not.toBeNull();
      expect(response.body.data.request.nextAction).toBe('waiting_return');

      const notes = await Notification.find({ type: 'return_initiated', resourceId: id });
      expect(notes.map((note) => String(note.recipient))).toEqual([lender.id]);
    });

    it('is not completed by the borrower alone, however many times they confirm', async () => {
      const { id } = await onLoan();
      await startReturn(borrower, id);

      for (const act of [startReturn, confirmReturn, confirmReturn]) {
        const response = await act(borrower, id);
        expect(response.status).toBe(200);
        expect(statusOf(response)).toBe('return_pending');
      }
      expect((await BorrowRequest.findById(id)).status).toBe('return_pending');
      expect(await notificationCount('return_initiated', id)).toBe(1);
      expect(await notificationCount('transaction_completed', id)).toBe(0);
    });

    it('cannot be confirmed by the lender before the borrower has started it', async () => {
      const { id } = await onLoan();
      const response = await confirmReturn(lender, id);

      expect(response.status).toBe(409);
      expect((await BorrowRequest.findById(id)).status).toBe('borrowed');
    });

    it('completes only once the lender confirms, and tells both people', async () => {
      const { id } = await onLoan();
      await startReturn(borrower, id);
      const done = await confirmReturn(lender, id);

      expect(statusOf(done)).toBe('completed');
      expect(done.body.data.request.nextAction).toBeNull();
      const notes = await Notification.find({ type: 'transaction_completed', resourceId: id });
      expect(notes.map((note) => String(note.recipient)).sort()).toEqual([lender.id, borrower.id].sort());
    });

    it('is safe to repeat after completion', async () => {
      const { id } = await onLoan();
      await startReturn(borrower, id);
      await confirmReturn(lender, id);

      for (const [who, act] of [[lender, confirmReturn], [borrower, startReturn], [borrower, confirmReturn], [lender, handover]]) {
        const response = await act(who, id);
        expect(response.status).toBe(200);
        expect(statusOf(response)).toBe('completed');
      }
      expect(await notificationCount('transaction_completed', id)).toBe(2);
    });

    it('cannot be confirmed for a request that never became a loan', async () => {
      const lenderA = await newStudent(testApp);
      const borrowerA = await newStudent(testApp);
      const item = await newListing(lenderA);
      const id = (
        await borrowerA.agent.post('/api/v1/requests').set(HEADERS).send({ itemId: item.id, startDate: dayISO(10), endDate: dayISO(12) })
      ).body.data.request.id;

      expect((await startReturn(borrowerA, id)).status).toBe(409);
      expect((await confirmReturn(lenderA, id)).status).toBe(409);
    });
  });

  describe('effects on the rest of the app', () => {
    it('keeps the dates blocked while the item is out, and frees them once it is back', async () => {
      const { item, id } = await setUp();
      const other = await newStudent(testApp);
      const ask = () =>
        other.agent.post('/api/v1/requests').set(HEADERS).send({ itemId: item.id, startDate: dayISO(10), endDate: dayISO(12) });

      expect((await ask()).status).toBe(409);
      await handover(lender, id);
      await handover(borrower, id);
      expect((await ask()).status).toBe(409);
      await startReturn(borrower, id);
      expect((await ask()).status).toBe(409);

      await confirmReturn(lender, id);
      expect((await ask()).status).toBe(201);
    });

    it('stops the lender deleting or pausing an item while it is out on loan, but not afterwards', async () => {
      const { item, id } = await setUp();
      await handover(lender, id);
      await handover(borrower, id);

      const pause = () => lender.agent.patch(`/api/v1/items/${item.id}/status`).set(HEADERS).send({ status: 'inactive' });
      expect((await pause()).status).toBe(409);

      await startReturn(borrower, id);
      await confirmReturn(lender, id);
      expect((await pause()).status).toBe(200);
    });

    it('tells each person what they can do next, as seen from their own side', async () => {
      const { id } = await setUp();
      const get = (who) => who.agent.get(`/api/v1/requests/${id}`);

      expect((await get(lender)).body.data.request).toMatchObject({ viewerRole: 'lender', nextAction: 'confirm_handover' });
      expect((await get(borrower)).body.data.request).toMatchObject({ viewerRole: 'borrower', nextAction: 'confirm_handover' });

      await handover(lender, id);
      await handover(borrower, id);
      expect((await get(lender)).body.data.request.nextAction).toBe('on_loan');
      expect((await get(borrower)).body.data.request.nextAction).toBe('initiate_return');
    });

    it('counts a finished loan for both people on their profiles', async () => {
      const { item } = await setUp();
      await completedLoan(lender, borrower, item.id, 30, 32);
      const response = await stranger.agent.get(`/api/v1/students/${lender.id}`);
      const asBorrower = await stranger.agent.get(`/api/v1/students/${borrower.id}`);

      expect(response.body.data.stats).toEqual({ lent: 1, borrowed: 0 });
      expect(asBorrower.body.data.stats).toEqual({ lent: 0, borrowed: 1 });
    });
  });
});
