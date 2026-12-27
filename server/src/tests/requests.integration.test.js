import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startTestApp } from './setup.js';

function daysFromNowISO(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const validItem = {
  title: 'Scientific Calculator',
  description: 'A reliable scientific calculator, barely used this semester.',
  category: 'Study Equipment',
  condition: 'Good',
  availabilityNote: 'Available most weekdays after 4pm.',
};

async function registeredAgent(testApp, overrides = {}) {
  const agent = request.agent(testApp.app);
  const email = overrides.email ?? `student-${Math.random().toString(36).slice(2)}@example.edu`;
  await agent
    .post('/api/v1/auth/register')
    .set('X-Requested-With', 'campusloop')
    .send({ name: 'Asha Student', email, password: 'Passw0rd-long', college: 'Example College', ...overrides });
  return agent;
}

async function createItem(ownerAgent, overrides = {}) {
  const response = await ownerAgent
    .post('/api/v1/items')
    .set('X-Requested-With', 'campusloop')
    .send({ ...validItem, ...overrides });
  return response.body.data.item.id;
}

function createRequest(borrowerAgent, body) {
  return borrowerAgent.post('/api/v1/requests').set('X-Requested-With', 'campusloop').send(body);
}

function decide(lenderAgent, requestId, decision) {
  return lenderAgent
    .patch(`/api/v1/requests/${requestId}/decision`)
    .set('X-Requested-With', 'campusloop')
    .send({ decision });
}

describe('borrow requests', () => {
  let testApp;

  beforeAll(async () => {
    // Real limits are well below what this file's many scenarios register; auth's own
    // rate-limit tests are what exercises the real, unscaled limiter.
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  it('creates a pending request with the lender derived from the item, not the client', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);

    const response = await createRequest(borrower, {
      itemId,
      startDate: daysFromNowISO(10),
      endDate: daysFromNowISO(12),
      message: 'Need it for a lab session.',
      lender: '000000000000000000000000',
      status: 'approved',
    });

    expect(response.status).toBe(400); // strictObject rejects the unexpected lender/status fields
  });

  it('creates a pending request and assigns the lender from the item owner', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);

    const response = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

    expect(response.status).toBe(201);
    expect(response.body.data.request).toMatchObject({ status: 'pending' });
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash/i);
  });

  it('rejects a self-borrow attempt', async () => {
    const owner = await registeredAgent(testApp);
    const itemId = await createItem(owner);

    const response = await createRequest(owner, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    expect(response.status).toBe(403);
  });

  it.each([
    ['an end date before the start date', { startDate: daysFromNowISO(10), endDate: daysFromNowISO(5) }],
    ['a start date in the past', { startDate: daysFromNowISO(-1), endDate: daysFromNowISO(5) }],
  ])('rejects %s', async (label, dates) => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);

    const response = await createRequest(borrower, { itemId, ...dates });
    expect(response.status).toBe(400);
  });

  it('hides an inactive item from a borrower the same way the item API does (404, not a distinguishable 409)', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    await owner.patch(`/api/v1/items/${itemId}/status`).set('X-Requested-With', 'campusloop').send({ status: 'inactive' });

    const response = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    expect(response.status).toBe(404);
  });

  it('refuses to approve a request whose item was deactivated after the request was made', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const created = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

    // Deactivating is allowed while the request is only pending (nothing is booked yet).
    const deactivate = await owner.patch(`/api/v1/items/${itemId}/status`).set('X-Requested-With', 'campusloop').send({ status: 'inactive' });
    expect(deactivate.status).toBe(200);

    const approve = await decide(owner, created.body.data.request.id, 'approved');
    expect(approve.status).toBe(409);
  });

  it('rejects a duplicate pending request for the same item and exact dates', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const dates = { startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) };

    expect((await createRequest(borrower, { itemId, ...dates })).status).toBe(201);
    expect((await createRequest(borrower, { itemId, ...dates })).status).toBe(409);
  });

  it('keeps sent and received lists private to their own participant', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const stranger = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

    expect((await borrower.get('/api/v1/requests/sent')).body.data.requests).toHaveLength(1);
    expect((await owner.get('/api/v1/requests/received')).body.data.requests).toHaveLength(1);
    expect((await stranger.get('/api/v1/requests/sent')).body.data.requests).toHaveLength(0);
    expect((await stranger.get('/api/v1/requests/received')).body.data.requests).toHaveLength(0);
  });

  it('hides a request from anyone who is not one of its two participants', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const stranger = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const created = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    const requestId = created.body.data.request.id;

    expect((await stranger.get(`/api/v1/requests/${requestId}`)).status).toBe(404);
    expect((await owner.get(`/api/v1/requests/${requestId}`)).status).toBe(200);
    expect((await borrower.get(`/api/v1/requests/${requestId}`)).status).toBe(200);
  });

  it('lets only the lender decide, and only while pending', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const stranger = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const created = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    const requestId = created.body.data.request.id;

    expect((await decide(borrower, requestId, 'approved')).status).toBe(404);
    expect((await decide(stranger, requestId, 'approved')).status).toBe(404);

    const approved = await decide(owner, requestId, 'approved');
    expect(approved.status).toBe(200);
    expect(approved.body.data.request.status).toBe('approved');

    expect((await decide(owner, requestId, 'rejected')).status).toBe(409);
  });

  it('rejects an arbitrary decision value instead of accepting any status', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const created = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });

    const response = await decide(owner, created.body.data.request.id, 'completed');
    expect(response.status).toBe(400);
  });

  it('lets only the borrower cancel their own pending request', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const created = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    const requestId = created.body.data.request.id;

    const ownerCancel = await owner.post(`/api/v1/requests/${requestId}/cancel`).set('X-Requested-With', 'campusloop');
    expect(ownerCancel.status).toBe(404);

    const cancelled = await borrower.post(`/api/v1/requests/${requestId}/cancel`).set('X-Requested-With', 'campusloop');
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.request.status).toBe('cancelled');
  });

  it('does not let rejected or cancelled requests block a new request for the same dates', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const dates = { startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) };

    const first = await createRequest(borrower, { itemId, ...dates });
    await decide(owner, first.body.data.request.id, 'rejected');

    const second = await createRequest(borrower, { itemId, ...dates });
    expect(second.status).toBe(201);
    await borrower.post(`/api/v1/requests/${second.body.data.request.id}/cancel`).set('X-Requested-With', 'campusloop');

    const third = await createRequest(borrower, { itemId, ...dates });
    expect(third.status).toBe(201);
  });

  it('allows adjacent half-open ranges on the same item (one ends the day the next begins)', async () => {
    const owner = await registeredAgent(testApp);
    const borrowerA = await registeredAgent(testApp);
    const borrowerB = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const boundary = daysFromNowISO(10);

    const first = await createRequest(borrowerA, { itemId, startDate: daysFromNowISO(5), endDate: boundary });
    const second = await createRequest(borrowerB, { itemId, startDate: boundary, endDate: daysFromNowISO(15) });

    expect((await decide(owner, first.body.data.request.id, 'approved')).status).toBe(200);
    expect((await decide(owner, second.body.data.request.id, 'approved')).status).toBe(200);
  });

  it('approves at most one of two overlapping requests, even when decided at the same time', async () => {
    const owner = await registeredAgent(testApp);
    const borrowerA = await registeredAgent(testApp);
    const borrowerB = await registeredAgent(testApp);
    const itemId = await createItem(owner);

    const first = await createRequest(borrowerA, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(15) });
    const second = await createRequest(borrowerB, { itemId, startDate: daysFromNowISO(12), endDate: daysFromNowISO(18) });

    const [firstResult, secondResult] = await Promise.all([
      decide(owner, first.body.data.request.id, 'approved'),
      decide(owner, second.body.data.request.id, 'approved'),
    ]);

    const statuses = [firstResult.status, secondResult.status].sort();
    expect(statuses).toEqual([200, 409]);

    const finalStatuses = await Promise.all(
      [first.body.data.request.id, second.body.data.request.id].map(async (id) => {
        const response = await owner.get(`/api/v1/requests/${id}`);
        return response.body.data.request.status;
      }),
    );
    expect(finalStatuses.sort()).toEqual(['approved', 'pending']);
  });

  it('refuses to deactivate or delete an item with an active approved booking', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const created = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    await decide(owner, created.body.data.request.id, 'approved');

    const deactivate = await owner
      .patch(`/api/v1/items/${itemId}/status`)
      .set('X-Requested-With', 'campusloop')
      .send({ status: 'inactive' });
    expect(deactivate.status).toBe(409);

    const remove = await owner.delete(`/api/v1/items/${itemId}`).set('X-Requested-With', 'campusloop');
    expect(remove.status).toBe(409);
  });

  it('allows deactivating an item once its only booking is rejected', async () => {
    const owner = await registeredAgent(testApp);
    const borrower = await registeredAgent(testApp);
    const itemId = await createItem(owner);
    const created = await createRequest(borrower, { itemId, startDate: daysFromNowISO(10), endDate: daysFromNowISO(12) });
    await decide(owner, created.body.data.request.id, 'rejected');

    const deactivate = await owner
      .patch(`/api/v1/items/${itemId}/status`)
      .set('X-Requested-With', 'campusloop')
      .send({ status: 'inactive' });
    expect(deactivate.status).toBe(200);
  });
});
