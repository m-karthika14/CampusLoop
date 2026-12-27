import request from 'supertest';
import { expect } from 'vitest';

export const HEADERS = { 'X-Requested-With': 'campusloop' };

export function dayISO(offset) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export async function newStudent(testApp, overrides = {}) {
  const agent = request.agent(testApp.app);
  const email = `student-${Math.random().toString(36).slice(2)}@example.edu`;
  const response = await agent
    .post('/api/v1/auth/register')
    .set(HEADERS)
    .send({ name: 'Test Student', email, password: 'Passw0rd-long', college: 'Example College', ...overrides });
  return { agent, email, id: response.body.data.user.id };
}

export async function newListing(owner, title = 'Loan Calculator') {
  const response = await owner.agent.post('/api/v1/items').set(HEADERS).send({
    title,
    description: 'A reliable scientific calculator, barely used.',
    category: 'Study Equipment',
    condition: 'Good',
    availabilityNote: 'Weekdays after 4pm.',
  });
  return response.body.data.item;
}

/** A request for the given day offsets, approved by the lender. Returns the request id. */
export async function approvedRequest(lender, borrower, itemId, start = 10, end = 12) {
  const created = await borrower.agent
    .post('/api/v1/requests')
    .set(HEADERS)
    .send({ itemId, startDate: dayISO(start), endDate: dayISO(end) });
  expect(created.status).toBe(201);
  const decided = await lender.agent
    .patch(`/api/v1/requests/${created.body.data.request.id}/decision`)
    .set(HEADERS)
    .send({ decision: 'approved' });
  expect(decided.status).toBe(200);
  return created.body.data.request.id;
}

export const post = (who, id, step) => who.agent.post(`/api/v1/requests/${id}/${step}`).set(HEADERS);
export const handover = (who, id) => post(who, id, 'handover-confirmations');
export const startReturn = (who, id) => post(who, id, 'return-initiation');
export const confirmReturn = (who, id) => post(who, id, 'return-confirmations');
export const statusOf = (response) => response.body.data.request.status;

/** Runs a whole loan to completion. */
export async function completedLoan(lender, borrower, itemId, start, end) {
  const id = await approvedRequest(lender, borrower, itemId, start, end);
  await handover(lender, id);
  await handover(borrower, id);
  await startReturn(borrower, id);
  await confirmReturn(lender, id);
  return id;
}

export const review = (who, body) => who.agent.post('/api/v1/reviews').set(HEADERS).send(body);
