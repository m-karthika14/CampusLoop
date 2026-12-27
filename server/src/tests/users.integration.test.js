import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Item } from '../models/Item.model.js';
import { User } from '../models/User.model.js';
import { startTestApp } from './setup.js';

const HEADERS = { 'X-Requested-With': 'campusloop' };

async function registeredAgent(testApp, overrides = {}) {
  const agent = request.agent(testApp.app);
  const email = overrides.email ?? `student-${Math.random().toString(36).slice(2)}@example.edu`;
  const response = await agent
    .post('/api/v1/auth/register')
    .set(HEADERS)
    .send({ name: 'Asha Student', email, password: 'Passw0rd-long', college: 'Example College', ...overrides });
  return { agent, email, id: response.body.data.user.id };
}

const listing = {
  title: 'Scientific Calculator',
  description: 'A reliable scientific calculator, barely used this semester.',
  category: 'Study Equipment',
  condition: 'Good',
  availabilityNote: 'Available most weekdays after 4pm.',
};

describe('profiles and the student directory', () => {
  let testApp;

  beforeAll(async () => {
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  describe('own profile', () => {
    it('requires a session', async () => {
      const response = await request(testApp.app).get('/api/v1/users/me');
      expect(response.status).toBe(401);
    });

    it('returns the own profile without the password hash', async () => {
      const { agent, email } = await registeredAgent(testApp);
      const response = await agent.get('/api/v1/users/me');

      expect(response.status).toBe(200);
      expect(response.body.data.user.email).toBe(email);
      expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
    });

    it('updates the permitted fields', async () => {
      const { agent } = await registeredAgent(testApp);
      const response = await agent.patch('/api/v1/users/me').set(HEADERS).send({
        name: 'Asha Verma',
        college: 'Northfield College',
        department: 'Physics',
        studyYear: 3,
        bio: 'Always lending out lab gear.',
        avatarUrl: 'https://example.com/asha.png',
      });

      expect(response.status).toBe(200);
      expect(response.body.data.user).toMatchObject({
        name: 'Asha Verma',
        college: 'Northfield College',
        department: 'Physics',
        studyYear: 3,
        bio: 'Always lending out lab gear.',
        avatarUrl: 'https://example.com/asha.png',
      });

      const reread = await agent.get('/api/v1/users/me');
      expect(reread.body.data.user.department).toBe('Physics');
    });

    it('clears an optional field when it is sent empty or null', async () => {
      const { agent } = await registeredAgent(testApp, { department: 'Chemistry', studyYear: 2 });
      await agent.patch('/api/v1/users/me').set(HEADERS).send({ bio: 'Hello there' });

      const response = await agent
        .patch('/api/v1/users/me')
        .set(HEADERS)
        .send({ department: '', bio: '', studyYear: null });

      expect(response.status).toBe(200);
      expect(response.body.data.user).toMatchObject({ department: null, bio: null, studyYear: null });
    });

    it.each([
      ['email', { email: 'someone-else@example.edu' }],
      ['isActive', { isActive: false }],
      ['passwordHash', { passwordHash: 'x' }],
      ['an unknown field', { role: 'admin' }],
    ])('rejects %s instead of silently ignoring it', async (label, body) => {
      const { agent, email } = await registeredAgent(testApp);
      const response = await agent.patch('/api/v1/users/me').set(HEADERS).send(body);

      expect(response.status).toBe(400);
      const me = await agent.get('/api/v1/users/me');
      expect(me.body.data.user.email).toBe(email);
    });

    it.each([
      ['a too-short name', { name: 'A' }],
      ['an http avatar link', { avatarUrl: 'http://example.com/a.png' }],
      ['a non-url avatar', { avatarUrl: 'javascript:alert(1)' }],
      ['an over-long bio', { bio: 'x'.repeat(501) }],
      ['a study year out of range', { studyYear: 9 }],
      ['a fractional study year', { studyYear: 2.5 }],
    ])('rejects %s', async (label, body) => {
      const { agent } = await registeredAgent(testApp);
      const response = await agent.patch('/api/v1/users/me').set(HEADERS).send(body);
      expect(response.status).toBe(400);
    });

    it('cannot be updated without the CSRF header', async () => {
      const { agent } = await registeredAgent(testApp);
      const response = await agent.patch('/api/v1/users/me').send({ name: 'Nope Nope' });
      expect(response.status).toBe(403);
    });
  });

  describe('student directory', () => {
    it('requires a session', async () => {
      const response = await request(testApp.app).get('/api/v1/students');
      expect(response.status).toBe(401);
    });

    it('lists students with only public fields', async () => {
      const { agent } = await registeredAgent(testApp, { name: 'Directory Viewer' });
      const response = await agent.get('/api/v1/students?search=Directory%20Viewer');

      expect(response.status).toBe(200);
      const [student] = response.body.data.students;
      expect(student.name).toBe('Directory Viewer');
      expect(Object.keys(student).sort()).toEqual(
        ['avatarUrl', 'bio', 'college', 'department', 'id', 'memberSince', 'name', 'rating', 'studyYear'].sort(),
      );
      expect(JSON.stringify(response.body)).not.toMatch(/@example\.edu|passwordHash/);
    });

    it('searches by name, college and department, case-insensitively', async () => {
      const { agent } = await registeredAgent(testApp, {
        name: 'Quillon Zebrowski',
        college: 'Harrowgate Institute',
        department: 'Marine Biology',
      });

      for (const term of ['quillon', 'HARROWGATE', 'marine bio']) {
        const response = await agent.get(`/api/v1/students?search=${encodeURIComponent(term)}`);
        expect(response.body.data.students.map((s) => s.name)).toContain('Quillon Zebrowski');
      }
    });

    it('treats the search text literally, not as a pattern', async () => {
      const { agent } = await registeredAgent(testApp);

      const wildcard = await agent.get('/api/v1/students?search=.*');
      expect(wildcard.status).toBe(200);
      expect(wildcard.body.data.students).toHaveLength(0);

      const broken = await agent.get(`/api/v1/students?search=${encodeURIComponent('(unclosed[')}`);
      expect(broken.status).toBe(200);
    });

    it('filters by department and study year', async () => {
      const { agent } = await registeredAgent(testApp, {
        name: 'Filterable Student',
        department: 'Astrophysics Filter',
        studyYear: 4,
      });

      const byDepartment = await agent.get('/api/v1/students?department=Astrophysics%20Filter');
      expect(byDepartment.body.data.students.map((s) => s.name)).toEqual(['Filterable Student']);

      const wrongYear = await agent.get('/api/v1/students?department=Astrophysics%20Filter&studyYear=1');
      expect(wrongYear.body.data.students).toHaveLength(0);

      const rightYear = await agent.get('/api/v1/students?department=Astrophysics%20Filter&studyYear=4');
      expect(rightYear.body.data.students).toHaveLength(1);
    });

    it('offers the known departments as filter choices', async () => {
      const { agent } = await registeredAgent(testApp, { department: 'Facet Department' });
      const response = await agent.get('/api/v1/students?limit=1');
      expect(response.body.data.departments).toContain('Facet Department');
    });

    it('paginates and caps the page size', async () => {
      const { agent } = await registeredAgent(testApp);
      await registeredAgent(testApp);
      await registeredAgent(testApp);

      const response = await agent.get('/api/v1/students?limit=2&page=1');
      expect(response.body.data.students).toHaveLength(2);
      expect(response.body.data.totalPages).toBeGreaterThanOrEqual(2);

      const tooMany = await agent.get('/api/v1/students?limit=500');
      expect(tooMany.status).toBe(400);
    });

    it('rejects unknown query parameters', async () => {
      const { agent } = await registeredAgent(testApp);
      const response = await agent.get('/api/v1/students?email=a@b.c');
      expect(response.status).toBe(400);
    });

    it('hides deactivated accounts', async () => {
      const { agent } = await registeredAgent(testApp);
      const { id } = await registeredAgent(testApp, { name: 'Soon Deactivated' });
      await User.updateOne({ _id: id }, { isActive: false });

      const list = await agent.get('/api/v1/students?search=Soon%20Deactivated');
      expect(list.body.data.students).toHaveLength(0);
      const profile = await agent.get(`/api/v1/students/${id}`);
      expect(profile.status).toBe(404);
    });
  });

  describe('public student profile', () => {
    it('requires a session', async () => {
      const { id } = await registeredAgent(testApp);
      const response = await request(testApp.app).get(`/api/v1/students/${id}`);
      expect(response.status).toBe(401);
    });

    it('shows public details and only active, undeleted listings', async () => {
      const lender = await registeredAgent(testApp, { name: 'Lena Lender', department: 'Design' });
      const viewer = await registeredAgent(testApp);

      const active = await lender.agent.post('/api/v1/items').set(HEADERS).send({ ...listing, title: 'Visible Camera' });
      const inactive = await lender.agent.post('/api/v1/items').set(HEADERS).send({ ...listing, title: 'Hidden Tripod' });
      const deleted = await lender.agent.post('/api/v1/items').set(HEADERS).send({ ...listing, title: 'Deleted Lens' });
      await lender.agent
        .patch(`/api/v1/items/${inactive.body.data.item.id}/status`)
        .set(HEADERS)
        .send({ status: 'inactive' });
      await Item.updateOne({ _id: deleted.body.data.item.id }, { deletedAt: new Date() });
      expect(active.status).toBe(201);

      const response = await viewer.agent.get(`/api/v1/students/${lender.id}`);

      expect(response.status).toBe(200);
      expect(response.body.data.student).toMatchObject({ id: lender.id, name: 'Lena Lender', department: 'Design' });
      expect(response.body.data.items.map((item) => item.title)).toEqual(['Visible Camera']);
    });

    it('never exposes the email or other private data', async () => {
      const target = await registeredAgent(testApp);
      const viewer = await registeredAgent(testApp);

      const response = await viewer.agent.get(`/api/v1/students/${target.id}`);

      expect(response.body.data.student).not.toHaveProperty('email');
      expect(JSON.stringify(response.body)).not.toContain(target.email);
      expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|isActive/);
    });

    it.each([
      ['a malformed id', 'not-an-id'],
      ['an unknown id', '000000000000000000000000'],
    ])('returns 404 for %s', async (label, id) => {
      const { agent } = await registeredAgent(testApp);
      const response = await agent.get(`/api/v1/students/${id}`);
      expect(response.status).toBe(404);
    });
  });
});
