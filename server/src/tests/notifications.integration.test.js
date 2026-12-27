import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Notification } from '../models/Notification.model.js';
import { notifyRequestEvent } from '../modules/notifications/notification.service.js';
import { startTestApp } from './setup.js';

const HEADERS = { 'X-Requested-With': 'campusloop' };

const dayISO = (offset) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

async function student(testApp, overrides = {}) {
  const agent = request.agent(testApp.app);
  const email = `student-${Math.random().toString(36).slice(2)}@example.edu`;
  const response = await agent
    .post('/api/v1/auth/register')
    .set(HEADERS)
    .send({ name: 'Notif Student', email, password: 'Passw0rd-long', college: 'Example College', ...overrides });
  return { agent, email, id: response.body.data.user.id };
}

async function listing(lender, title = 'Notification Calculator') {
  const response = await lender.agent.post('/api/v1/items').set(HEADERS).send({
    title,
    description: 'A reliable scientific calculator, barely used.',
    category: 'Study Equipment',
    condition: 'Good',
    availabilityNote: 'Weekdays after 4pm.',
  });
  return response.body.data.item;
}

async function ask(borrower, itemId, start = 10, end = 12) {
  const response = await borrower.agent
    .post('/api/v1/requests')
    .set(HEADERS)
    .send({ itemId, startDate: dayISO(start), endDate: dayISO(end) });
  return response;
}

const inbox = async (who, query = '') => (await who.agent.get(`/api/v1/notifications${query}`)).body.data;

describe('notifications', () => {
  let testApp;

  beforeAll(async () => {
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  describe('delivery on request events', () => {
    it('tells the lender about a new request, and nobody else', async () => {
      const lender = await student(testApp, { name: 'Lena Lender' });
      const borrower = await student(testApp, { name: 'Bo Borrower' });
      const bystander = await student(testApp);
      const item = await listing(lender, 'Quartz Calculator');

      expect((await ask(borrower, item.id)).status).toBe(201);

      const { notifications, unreadCount } = await inbox(lender);
      expect(unreadCount).toBe(1);
      expect(notifications).toHaveLength(1);
      expect(notifications[0]).toMatchObject({ type: 'request_received', read: false, resourceType: 'request' });
      expect(notifications[0].message).toContain('Bo Borrower');
      expect(notifications[0].message).toContain('Quartz Calculator');

      expect((await inbox(borrower)).notifications).toHaveLength(0);
      expect((await inbox(bystander)).notifications).toHaveLength(0);
    });

    it('tells the borrower when a request is approved or rejected', async () => {
      const lender = await student(testApp, { name: 'Lena Lender' });
      const borrower = await student(testApp);
      const item = await listing(lender, 'Opal Calculator');
      const approved = (await ask(borrower, item.id, 10, 12)).body.data.request;
      const rejected = (await ask(borrower, item.id, 20, 22)).body.data.request;

      await lender.agent.patch(`/api/v1/requests/${approved.id}/decision`).set(HEADERS).send({ decision: 'approved' });
      await lender.agent.patch(`/api/v1/requests/${rejected.id}/decision`).set(HEADERS).send({ decision: 'rejected' });

      const types = (await inbox(borrower)).notifications.map((entry) => entry.type).sort();
      expect(types).toEqual(['request_approved', 'request_rejected']);
      const approvedNote = (await inbox(borrower)).notifications.find((entry) => entry.type === 'request_approved');
      expect(approvedNote.message).toBe('Lena Lender approved your request for Opal Calculator');
      expect(approvedNote.resourceId).toBe(approved.id);
    });

    it('tells the lender when a borrower cancels', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp, { name: 'Cleo Canceller' });
      const item = await listing(lender, 'Topaz Calculator');
      const created = (await ask(borrower, item.id)).body.data.request;

      await borrower.agent.post(`/api/v1/requests/${created.id}/cancel`).set(HEADERS);

      const types = (await inbox(lender)).notifications.map((entry) => entry.type);
      expect(types).toContain('request_cancelled');
      expect((await inbox(lender)).notifications.find((entry) => entry.type === 'request_cancelled').message).toContain('Cleo Canceller');
    });

    it('never puts an email address or the request message into a notification', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const item = await listing(lender);
      await borrower.agent
        .post('/api/v1/requests')
        .set(HEADERS)
        .send({ itemId: item.id, startDate: dayISO(10), endDate: dayISO(12), message: 'call me on 555-0100 secret-note' });

      const text = JSON.stringify(await inbox(lender));
      expect(text).not.toContain(borrower.email);
      expect(text).not.toContain(lender.email);
      expect(text).not.toContain('555-0100');
      expect(text).not.toContain('secret-note');
    });

    it('does not notify anyone when the action itself fails', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const rival = await student(testApp);
      const item = await listing(lender);

      expect((await ask(borrower, item.id)).status).toBe(201);
      // An identical pending request is rejected, so it must not leave a second notification behind.
      expect((await ask(borrower, item.id)).status).toBe(409);
      expect((await inbox(lender)).notifications).toHaveLength(1);

      // Two overlapping requests: the second approval fails, so its borrower hears nothing.
      const first = (await ask(rival, item.id, 11, 13)).body.data.request;
      const second = (await ask(borrower, item.id, 12, 14)).body.data.request;
      await lender.agent.patch(`/api/v1/requests/${first.id}/decision`).set(HEADERS).send({ decision: 'approved' });
      const failed = await lender.agent.patch(`/api/v1/requests/${second.id}/decision`).set(HEADERS).send({ decision: 'approved' });

      expect(failed.status).toBe(409);
      const borrowerTypes = (await inbox(borrower)).notifications.map((entry) => entry.type);
      expect(borrowerTypes).not.toContain('request_approved');
    });

    it('is idempotent: the same event is never delivered twice', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const item = await listing(lender);
      const created = (await ask(borrower, item.id)).body.data.request;

      await notifyRequestEvent('request_received', created.id);
      await notifyRequestEvent('request_received', created.id);

      expect(await Notification.countDocuments({ resourceId: created.id, type: 'request_received' })).toBe(1);
    });
  });

  describe('reading and privacy', () => {
    it('requires a session for every endpoint', async () => {
      const calls = [
        request(testApp.app).get('/api/v1/notifications'),
        request(testApp.app).get('/api/v1/notifications/unread-count'),
        request(testApp.app).post('/api/v1/notifications/read-all').set(HEADERS),
        request(testApp.app).patch('/api/v1/notifications/000000000000000000000000/read').set(HEADERS),
      ];
      for (const response of await Promise.all(calls)) expect(response.status).toBe(401);
    });

    it('lets a student mark only their own notification as read', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const intruder = await student(testApp);
      const item = await listing(lender);
      await ask(borrower, item.id);
      const [note] = (await inbox(lender)).notifications;

      const stolen = await intruder.agent.patch(`/api/v1/notifications/${note.id}/read`).set(HEADERS);
      expect(stolen.status).toBe(404);
      expect((await inbox(lender)).unreadCount).toBe(1);

      const own = await lender.agent.patch(`/api/v1/notifications/${note.id}/read`).set(HEADERS);
      expect(own.status).toBe(200);
      expect(own.body.data.notification.read).toBe(true);
      expect(own.body.data.unreadCount).toBe(0);
    });

    it('keeps the unread count in step and is safe to repeat', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const item = await listing(lender);
      await ask(borrower, item.id, 10, 12);
      await ask(borrower, item.id, 20, 22);
      const { notifications } = await inbox(lender);
      expect((await lender.agent.get('/api/v1/notifications/unread-count')).body.data.unreadCount).toBe(2);

      await lender.agent.patch(`/api/v1/notifications/${notifications[0].id}/read`).set(HEADERS);
      const again = await lender.agent.patch(`/api/v1/notifications/${notifications[0].id}/read`).set(HEADERS);

      expect(again.body.data.unreadCount).toBe(1);
      expect((await lender.agent.get('/api/v1/notifications/unread-count')).body.data.unreadCount).toBe(1);
    });

    it('marks everything read for the caller only', async () => {
      const lender = await student(testApp);
      const other = await student(testApp);
      const borrower = await student(testApp);
      const mine = await listing(lender);
      const theirs = await listing(other);
      await ask(borrower, mine.id);
      await ask(borrower, theirs.id);

      const response = await lender.agent.post('/api/v1/notifications/read-all').set(HEADERS);

      expect(response.body.data).toMatchObject({ updated: 1, unreadCount: 0 });
      expect((await inbox(lender)).unreadCount).toBe(0);
      expect((await inbox(other)).unreadCount).toBe(1);
    });

    it('filters to unread and paginates newest first', async () => {
      const lender = await student(testApp);
      const borrower = await student(testApp);
      const item = await listing(lender);
      for (const offset of [10, 20, 30]) await ask(borrower, item.id, offset, offset + 2);
      const all = (await inbox(lender)).notifications;
      await lender.agent.patch(`/api/v1/notifications/${all[0].id}/read`).set(HEADERS);

      const unread = await inbox(lender, '?unread=true');
      expect(unread.notifications).toHaveLength(2);
      expect(unread.notifications.every((entry) => !entry.read)).toBe(true);

      const page = await inbox(lender, '?limit=2&page=2');
      expect(page.notifications).toHaveLength(1);
      expect(page.totalPages).toBe(2);
      const times = all.map((entry) => new Date(entry.createdAt).getTime());
      expect([...times].sort((a, b) => b - a)).toEqual(times);
    });

    it('rejects bad ids, unknown filters and a missing CSRF header', async () => {
      const { agent } = await student(testApp);
      expect((await agent.patch('/api/v1/notifications/not-an-id/read').set(HEADERS)).status).toBe(404);
      expect((await agent.get('/api/v1/notifications?recipient=someone')).status).toBe(400);
      expect((await agent.get('/api/v1/notifications?limit=500')).status).toBe(400);
      expect((await agent.post('/api/v1/notifications/read-all')).status).toBe(403);
    });

    it('is never cached', async () => {
      const { agent } = await student(testApp);
      expect((await agent.get('/api/v1/notifications')).headers['cache-control']).toContain('no-store');
    });
  });
});
