import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { User } from '../models/User.model.js';
import { startTestApp, TEST_SECRET } from './setup.js';

const student = {
  name: 'Asha Student',
  email: 'asha@example.edu',
  password: 'Passw0rd-long',
  college: 'Example College',
};

describe('authentication', () => {
  let testApp;

  const post = (path, body, agent = request(testApp.app)) =>
    agent.post(`/api/v1/auth${path}`).set('X-Requested-With', 'campusloop').send(body);

  beforeAll(async () => {
    testApp = await startTestApp();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  it('registers, hashes the password and sets an HttpOnly session cookie', async () => {
    const response = await post('/register', { ...student, email: '  Asha@Example.EDU ' });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe('asha@example.edu');
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);
    expect(response.headers['set-cookie'][0]).toMatch(/campusloop_session=.+HttpOnly.+SameSite=Lax/);

    const stored = await User.findOne().select('+passwordHash');
    expect(stored.passwordHash).not.toBe(student.password);
  });

  it('rejects a duplicate email', async () => {
    await post('/register', student);
    const response = await post('/register', student);

    expect(response.status).toBe(409);
  });

  it.each([
    ['an invalid email', { email: 'nope' }, 'email'],
    ['a weak password', { password: 'short' }, 'password'],
    ['a missing college', { college: undefined }, 'college'],
  ])('rejects %s', async (label, change, field) => {
    const response = await post('/register', { ...student, ...change });

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toContain(field);
  });

  it('rejects fields the client may not set', async () => {
    const response = await post('/register', { ...student, isActive: false });

    expect(response.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });

  it('keeps a session through login, me and logout', async () => {
    await post('/register', student);
    const agent = request.agent(testApp.app);

    expect((await post('/login', { email: student.email, password: student.password }, agent)).status).toBe(200);
    expect((await agent.get('/api/v1/auth/me')).body.data.user.name).toBe(student.name);
    expect((await post('/logout', {}, agent)).status).toBe(204);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await post('/register', student);
    const wrong = await post('/login', { email: student.email, password: 'wrong-pass-1' });
    const unknown = await post('/login', { email: 'who@example.edu', password: 'wrong-pass-1' });

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('rejects forged, expired and deactivated sessions', async () => {
    const { body } = await post('/register', student);
    const { id } = body.data.user;
    const me = (token) => request(testApp.app).get('/api/v1/auth/me').set('Cookie', `campusloop_session=${token}`);
    const options = { subject: id, issuer: 'campusloop' };

    const valid = jwt.sign({}, TEST_SECRET, options);
    expect((await me(valid)).status).toBe(200);
    expect((await me(jwt.sign({}, 'x'.repeat(40), options))).status).toBe(401);
    expect((await me(jwt.sign({ exp: 1 }, TEST_SECRET, options))).status).toBe(401);

    await User.updateOne({ _id: id }, { isActive: false });
    expect((await me(valid)).status).toBe(401);
  });

  it('blocks state-changing requests without the app header or from another origin', async () => {
    const noHeader = await request(testApp.app).post('/api/v1/auth/register').send(student);
    const foreign = await post('/register', student).set('Origin', 'https://evil.example');

    expect(noHeader.status).toBe(403);
    expect(foreign.status).toBe(403);
    expect(await User.countDocuments()).toBe(0);
  });

  it('limits repeated failed logins', async () => {
    const attempt = () => post('/login', { email: 'target@example.edu', password: 'wrong-pass-1' });
    for (let i = 0; i < 10; i += 1) await attempt();

    expect((await attempt()).status).toBe(429);
  });

  it('answers unreadable requests with a client error', async () => {
    const response = await request(testApp.app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json; charset=latin9')
      .send('{}');

    expect(response.status).toBe(415);
  });

  // Keep last: it uses up the per-address allowance for this app instance.
  it('limits failed logins across many emails, including malformed ones', async () => {
    const statuses = [];
    for (let i = 0; i <= 100; i += 1) {
      statuses.push((await post('/login', { email: { toString: i }, password: 'x' })).status);
    }

    expect(statuses).not.toContain(500);
    expect(statuses.at(-1)).toBe(429);
  });
});
