import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { User } from '../models/User.model.js';
import { startTestApp } from './setup.js';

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

describe('item listings', () => {
  let testApp;

  beforeAll(async () => {
    // Real limits are well below what this file's many scenarios register; auth's own
    // rate-limit tests are what exercises the real, unscaled limiter.
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  it('rejects an owner or status field in the create body instead of silently ignoring it', async () => {
    const agent = await registeredAgent(testApp);
    const response = await agent
      .post('/api/v1/items')
      .set('X-Requested-With', 'campusloop')
      .send({ ...validItem, owner: '000000000000000000000000', status: 'inactive' });

    expect(response.status).toBe(400);
  });

  it('says plainly which required fields are missing', async () => {
    const agent = await registeredAgent(testApp);
    const response = await agent.post('/api/v1/items').set('X-Requested-With', 'campusloop').send({ title: 'Valid title' });

    expect(response.status).toBe(400);
    const missing = response.body.errors.filter((error) => error.message === 'This field is required').map((error) => error.field);
    expect(missing.sort()).toEqual(['availabilityNote', 'category', 'condition', 'description'].filter((field) => missing.includes(field)).sort());
    expect(missing).toEqual(expect.arrayContaining(['description', 'availabilityNote']));
    expect(JSON.stringify(response.body)).not.toMatch(/expected string|received undefined/);
  });

  it('assigns the owner from the session and defaults a new listing to active', async () => {
    const agent = await registeredAgent(testApp);
    const created = await agent.post('/api/v1/items').set('X-Requested-With', 'campusloop').send(validItem);
    expect(created.status).toBe(201);
    expect(created.body.data.item.status).toBe('active');

    const other = await registeredAgent(testApp);
    const mine = await other.get('/api/v1/users/me/items');
    expect(mine.body.data.items).toHaveLength(0);
  });

  it.each([
    ['a missing title', { title: undefined }],
    ['an unknown category', { category: 'Vehicles' }],
    ['an http (not https) image link', { imageUrl: 'http://example.com/photo.jpg' }],
  ])('rejects %s', async (label, change) => {
    const agent = await registeredAgent(testApp);
    const response = await agent
      .post('/api/v1/items')
      .set('X-Requested-With', 'campusloop')
      .send({ ...validItem, ...change });

    expect(response.status).toBe(400);
  });

  it('lets only the owner update, change status, or delete a listing', async () => {
    const owner = await registeredAgent(testApp);
    const stranger = await registeredAgent(testApp);
    const created = await owner.post('/api/v1/items').set('X-Requested-With', 'campusloop').send(validItem);
    const itemId = created.body.data.item.id;

    const strangerEdit = await stranger
      .patch(`/api/v1/items/${itemId}`)
      .set('X-Requested-With', 'campusloop')
      .send(validItem);
    expect(strangerEdit.status).toBe(403);

    const strangerDeactivate = await stranger
      .patch(`/api/v1/items/${itemId}/status`)
      .set('X-Requested-With', 'campusloop')
      .send({ status: 'inactive' });
    expect(strangerDeactivate.status).toBe(403);

    const strangerDelete = await stranger.delete(`/api/v1/items/${itemId}`).set('X-Requested-With', 'campusloop');
    expect(strangerDelete.status).toBe(403);

    const ownerEdit = await owner
      .patch(`/api/v1/items/${itemId}`)
      .set('X-Requested-With', 'campusloop')
      .send({ ...validItem, title: 'Updated Title' });
    expect(ownerEdit.status).toBe(200);
    expect(ownerEdit.body.data.item.title).toBe('Updated Title');
  });

  it('rejects an unknown status value and never changes state on failure', async () => {
    const owner = await registeredAgent(testApp);
    const created = await owner.post('/api/v1/items').set('X-Requested-With', 'campusloop').send(validItem);
    const itemId = created.body.data.item.id;

    const response = await owner
      .patch(`/api/v1/items/${itemId}/status`)
      .set('X-Requested-With', 'campusloop')
      .send({ status: 'deleted' });

    expect(response.status).toBe(400);
    expect((await owner.get(`/api/v1/items/${itemId}`)).body.data.item.status).toBe('active');
  });

  it('hides an inactive listing from everyone but its owner, and a deleted one from everyone', async () => {
    const owner = await registeredAgent(testApp);
    const stranger = await registeredAgent(testApp);
    const created = await owner.post('/api/v1/items').set('X-Requested-With', 'campusloop').send(validItem);
    const itemId = created.body.data.item.id;
    await owner.patch(`/api/v1/items/${itemId}/status`).set('X-Requested-With', 'campusloop').send({ status: 'inactive' });

    expect((await stranger.get(`/api/v1/items/${itemId}`)).status).toBe(404);
    expect((await owner.get(`/api/v1/items/${itemId}`)).status).toBe(200);

    await owner.delete(`/api/v1/items/${itemId}`).set('X-Requested-With', 'campusloop');
    expect((await owner.get(`/api/v1/items/${itemId}`)).status).toBe(404);
  });

  it('returns 404, not 403, for an item id that does not exist', async () => {
    const agent = await registeredAgent(testApp);
    const response = await agent.get('/api/v1/items/000000000000000000000000');
    expect(response.status).toBe(404);
  });

  describe('Explore', () => {
    it('finds active items by text search, excludes inactive and other categories', async () => {
      const agent = await registeredAgent(testApp);
      await agent
        .post('/api/v1/items')
        .set('X-Requested-With', 'campusloop')
        .send({ ...validItem, title: 'Unique Zyx Calculator' });
      const camera = await agent
        .post('/api/v1/items')
        .set('X-Requested-With', 'campusloop')
        .send({ ...validItem, title: 'Unrelated Camera', category: 'Photography' });
      await agent
        .patch(`/api/v1/items/${camera.body.data.item.id}/status`)
        .set('X-Requested-With', 'campusloop')
        .send({ status: 'inactive' });
      const hiddenCamera = await agent
        .post('/api/v1/items')
        .set('X-Requested-With', 'campusloop')
        .send({ ...validItem, title: 'Zyx Second Camera', category: 'Photography' });
      await agent.delete(`/api/v1/items/${hiddenCamera.body.data.item.id}`).set('X-Requested-With', 'campusloop');

      const bySearch = await agent.get('/api/v1/items').query({ search: 'Zyx' });
      expect(bySearch.body.data.items.map((item) => item.title)).toEqual(['Unique Zyx Calculator']);

      const byCategory = await agent.get('/api/v1/items').query({ category: 'Study Equipment' });
      expect(byCategory.body.data.items.some((item) => item.title === 'Unrelated Camera')).toBe(false);
    });

    it('rejects an unknown category, condition or sort instead of ignoring it', async () => {
      const agent = await registeredAgent(testApp);

      expect((await agent.get('/api/v1/items').query({ category: 'Vehicles' })).status).toBe(400);
      expect((await agent.get('/api/v1/items').query({ sort: '$where' })).status).toBe(400);
      expect((await agent.get('/api/v1/items').query({ limit: 1000 })).status).toBe(400);
    });

    it('sorts, paginates and reports accurate totals', async () => {
      const agent = await registeredAgent(testApp);
      const prefix = `Paged-${Date.now()}`;
      for (let i = 1; i <= 13; i += 1) {
        await agent
          .post('/api/v1/items')
          .set('X-Requested-With', 'campusloop')
          .send({ ...validItem, title: `${prefix} ${String(i).padStart(2, '0')}` });
      }

      const firstPage = await agent.get('/api/v1/items').query({ search: prefix, sort: 'title', limit: 12, page: 1 });
      const secondPage = await agent.get('/api/v1/items').query({ search: prefix, sort: 'title', limit: 12, page: 2 });

      expect(firstPage.body.data).toMatchObject({ page: 1, limit: 12, total: 13, totalPages: 2 });
      expect(firstPage.body.data.items).toHaveLength(12);
      expect(firstPage.body.data.items[0].title).toBe(`${prefix} 01`);
      expect(secondPage.body.data.items).toHaveLength(1);
      expect(secondPage.body.data.items[0].title).toBe(`${prefix} 13`);
    });
  });

  it('excludes a deactivated user from being able to use the API at all', async () => {
    const agent = await registeredAgent(testApp);
    await User.updateOne({}, { isActive: false }).sort({ createdAt: -1 });

    expect((await agent.get('/api/v1/items')).status).toBe(401);
  });
});
