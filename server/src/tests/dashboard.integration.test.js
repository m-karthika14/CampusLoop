import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { BorrowRequest } from '../models/BorrowRequest.model.js';
import { Item } from '../models/Item.model.js';
import { approvedRequest, confirmReturn, handover, newListing, newStudent, startReturn } from './helpers.js';
import { startTestApp } from './setup.js';

const HEADERS = { 'X-Requested-With': 'campusloop' };

const dayISO = (offset) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

async function student(testApp, overrides = {}) {
  const agent = request.agent(testApp.app);
  const response = await agent
    .post('/api/v1/auth/register')
    .set(HEADERS)
    .send({
      name: 'Dash Student',
      email: `student-${Math.random().toString(36).slice(2)}@example.edu`,
      password: 'Passw0rd-long',
      college: 'Example College',
      ...overrides,
    });
  return { agent, id: response.body.data.user.id };
}

async function listing(owner, title) {
  const response = await owner.agent.post('/api/v1/items').set(HEADERS).send({
    title,
    description: 'A reliable item, barely used this semester.',
    category: 'Study Equipment',
    condition: 'Good',
    availabilityNote: 'Weekdays after 4pm.',
  });
  return response.body.data.item;
}

async function ask(borrower, itemId, start, end) {
  const response = await borrower.agent
    .post('/api/v1/requests')
    .set(HEADERS)
    .send({ itemId, startDate: dayISO(start), endDate: dayISO(end) });
  return response.body.data.request;
}

const decide = (lender, id, decision) =>
  lender.agent.patch(`/api/v1/requests/${id}/decision`).set(HEADERS).send({ decision });

const summary = async (who) => (await who.agent.get('/api/v1/dashboard/summary')).body.data;

describe('dashboard summary', () => {
  let testApp;

  beforeAll(async () => {
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  it('requires a session', async () => {
    const response = await request(testApp.app).get('/api/v1/dashboard/summary');
    expect(response.status).toBe(401);
  });

  it('is all zeros and empty lists for a brand-new student', async () => {
    const fresh = await student(testApp);
    const data = await summary(fresh);

    expect(data.listings).toEqual({ active: 0, inactive: 0 });
    expect(data.requests).toEqual({
      incomingPending: 0,
      outgoingPending: 0,
      borrowing: 0,
      lending: 0,
      pendingActions: 0,
      completed: 0,
    });
    expect(data.unreadNotifications).toBe(0);
    expect([data.incoming, data.upcoming, data.recent]).toEqual([[], [], []]);
  });

  it('counts active, inactive and deleted listings correctly', async () => {
    const owner = await student(testApp);
    await listing(owner, 'Active One');
    await listing(owner, 'Active Two');
    const toDeactivate = await listing(owner, 'Gets Deactivated');
    const toDelete = await listing(owner, 'Gets Deleted');
    await owner.agent.patch(`/api/v1/items/${toDeactivate.id}/status`).set(HEADERS).send({ status: 'inactive' });
    await Item.updateOne({ _id: toDelete.id }, { deletedAt: new Date() });

    expect((await summary(owner)).listings).toEqual({ active: 2, inactive: 1 });
  });

  it('counts incoming and outgoing requests from the right side', async () => {
    const lender = await student(testApp);
    const borrower = await student(testApp);
    const item = await listing(lender, 'Counted Item');
    await ask(borrower, item.id, 10, 12);
    await ask(borrower, item.id, 20, 22);

    const lenderData = await summary(lender);
    const borrowerData = await summary(borrower);

    expect(lenderData.requests).toMatchObject({ incomingPending: 2, outgoingPending: 0 });
    expect(borrowerData.requests).toMatchObject({ incomingPending: 0, outgoingPending: 2 });
    expect(lenderData.incoming).toHaveLength(2);
    expect(lenderData.incoming[0].item.title).toBe('Counted Item');
    expect(borrowerData.incoming).toEqual([]);
  });

  it('moves a request from pending to borrowing and lending once approved', async () => {
    const lender = await student(testApp);
    const borrower = await student(testApp);
    const item = await listing(lender, 'Booked Item');
    const created = await ask(borrower, item.id, 10, 12);

    await decide(lender, created.id, 'approved');

    const lenderData = await summary(lender);
    const borrowerData = await summary(borrower);
    expect(lenderData.requests).toMatchObject({ incomingPending: 0, lending: 1, borrowing: 0 });
    expect(borrowerData.requests).toMatchObject({ outgoingPending: 0, borrowing: 1, lending: 0 });
    expect(lenderData.upcoming[0]).toMatchObject({ role: 'lending', status: 'approved' });
    expect(borrowerData.upcoming[0]).toMatchObject({ role: 'borrowing', startDate: dayISO(10) });
  });

  it('does not count rejected or cancelled requests anywhere', async () => {
    const lender = await student(testApp);
    const borrower = await student(testApp);
    const item = await listing(lender, 'Dead Requests');
    const rejected = await ask(borrower, item.id, 10, 12);
    const cancelled = await ask(borrower, item.id, 20, 22);
    await decide(lender, rejected.id, 'rejected');
    await borrower.agent.post(`/api/v1/requests/${cancelled.id}/cancel`).set(HEADERS);

    for (const who of [lender, borrower]) {
      expect((await summary(who)).requests).toEqual({
        incomingPending: 0,
        outgoingPending: 0,
        borrowing: 0,
        lending: 0,
        pendingActions: 0,
        completed: 0,
      });
    }
  });

  it('reports completed and awaiting-action requests from their persisted status', async () => {
    const lender = await student(testApp);
    const borrower = await student(testApp);
    const item = await listing(lender, 'Later Statuses');
    const first = await ask(borrower, item.id, 10, 12);
    const second = await ask(borrower, item.id, 20, 22);
    await BorrowRequest.updateOne({ _id: first.id }, { status: 'completed' });
    await BorrowRequest.updateOne({ _id: second.id }, { status: 'handover_pending' });

    for (const who of [lender, borrower]) {
      expect((await summary(who)).requests).toMatchObject({ completed: 1, pendingActions: 1 });
    }
  });

  it('lists only the confirmations this student still owes, from their own side', async () => {
    const lender = await newStudent(testApp);
    const borrower = await newStudent(testApp);
    const item = await newListing(lender, 'Owed Item');
    const id = await approvedRequest(lender, borrower, item.id);
    const owed = async (who) => {
      const data = await summary(who);
      return [data.requests.pendingActions, data.actions.map((entry) => entry.nextAction)];
    };

    // Approved: both people still have to confirm the handover.
    expect(await owed(lender)).toEqual([1, ['confirm_handover']]);
    expect(await owed(borrower)).toEqual([1, ['confirm_handover']]);

    // Once the lender has, only the borrower is still owing it.
    await handover(lender, id);
    expect(await owed(lender)).toEqual([0, []]);
    expect(await owed(borrower)).toEqual([1, ['confirm_handover']]);

    // Out on loan: nobody owes anything until the item comes back.
    await handover(borrower, id);
    expect(await owed(lender)).toEqual([0, []]);
    expect(await owed(borrower)).toEqual([0, []]);

    // The borrower says it is back: now the lender owes the confirmation.
    await startReturn(borrower, id);
    expect(await owed(lender)).toEqual([1, ['confirm_return']]);
    expect(await owed(borrower)).toEqual([0, []]);

    await confirmReturn(lender, id);
    expect(await owed(lender)).toEqual([0, []]);
    expect((await summary(lender)).requests.completed).toBe(1);
  });

  it('counts unread notifications and shows the latest few', async () => {
    const lender = await student(testApp);
    const borrower = await student(testApp);
    const item = await listing(lender, 'Notified Item');
    for (const offset of [10, 20, 30, 40, 50]) await ask(borrower, item.id, offset, offset + 2);

    const data = await summary(lender);
    expect(data.unreadNotifications).toBe(5);
    expect(data.recent).toHaveLength(4);

    await lender.agent.post('/api/v1/notifications/read-all').set(HEADERS);
    expect((await summary(lender)).unreadNotifications).toBe(0);
  });

  it('only ever shows the signed-in student’s own data', async () => {
    const busyLender = await student(testApp);
    const busyBorrower = await student(testApp);
    const stranger = await student(testApp);
    const item = await listing(busyLender, 'Someone Elses Item');
    await ask(busyBorrower, item.id, 10, 12);

    const data = await summary(stranger);

    expect(data.listings).toEqual({ active: 0, inactive: 0 });
    expect(data.requests.incomingPending + data.requests.outgoingPending).toBe(0);
    expect(data.unreadNotifications).toBe(0);
    expect([data.incoming, data.upcoming, data.recent]).toEqual([[], [], []]);
    expect(JSON.stringify(data)).not.toContain('Someone Elses Item');
  });

  it('is never cached', async () => {
    const { agent } = await student(testApp);
    expect((await agent.get('/api/v1/dashboard/summary')).headers['cache-control']).toContain('no-store');
  });
});
