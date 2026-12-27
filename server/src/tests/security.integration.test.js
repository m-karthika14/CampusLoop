import jwt from 'jsonwebtoken';
import request from 'supertest';
import { Writable } from 'node:stream';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../app.js';
import { loadEnv } from '../config/env.js';
import { createLogger } from '../config/logger.js';
import { SESSION_COOKIE } from '../config/sessionCookie.js';
import { User } from '../models/User.model.js';
import { approvedRequest, dayISO, HEADERS, newListing, newStudent } from './helpers.js';
import { startTestApp, TEST_SECRET } from './setup.js';

describe('security', () => {
  let testApp;

  beforeAll(async () => {
    testApp = await startTestApp({ RATE_LIMIT_SCALE: '1000' });
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  describe('response headers', () => {
    it('sends the standard security headers and does not advertise the framework', async () => {
      const response = await request(testApp.app).get('/api/v1/health');

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBeDefined();
      expect(response.headers['strict-transport-security']).toBeDefined();
      expect(response.headers['x-powered-by']).toBeUndefined();
      expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    });

    it('never lets a private API response be cached', async () => {
      const student = await newStudent(testApp);
      for (const path of ['/users/me', '/students', '/items', '/requests/sent', '/requests/received', '/notifications', '/dashboard/summary', '/auth/me']) {
        const response = await student.agent.get(`/api/v1${path}`);
        expect(response.headers['cache-control'], path).toContain('no-store');
      }
    });
  });

  describe('cross-origin access', () => {
    it('allows the app’s own origin, with credentials', async () => {
      const response = await request(testApp.app).get('/api/v1/health').set('Origin', 'http://localhost:5173');
      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(response.headers['access-control-allow-credentials']).toBe('true');
    });

    it('does not grant any other origin access', async () => {
      const response = await request(testApp.app).get('/api/v1/health').set('Origin', 'https://evil.example');
      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('refuses a state-changing request from another origin even with the right header', async () => {
      const student = await newStudent(testApp);
      const response = await student.agent
        .post('/api/v1/items')
        .set(HEADERS)
        .set('Origin', 'https://evil.example')
        .send({});
      expect(response.status).toBe(403);
    });
  });

  describe('session cookie', () => {
    const cookieOf = (response) => response.headers['set-cookie'].find((cookie) => cookie.startsWith(SESSION_COOKIE));

    it('is httpOnly and SameSite=Lax', async () => {
      const response = await request(testApp.app)
        .post('/api/v1/auth/register')
        .set(HEADERS)
        .send({ name: 'Cookie Student', email: `c-${Math.random().toString(36).slice(2)}@example.edu`, password: 'Passw0rd-long', college: 'Example College' });

      const cookie = cookieOf(response);
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Lax/i);
      expect(cookie).not.toMatch(/;\s*Secure/i);
    });

    it('is also Secure in production', async () => {
      // Same database connection, same code: only the environment differs.
      const env = loadEnv({ ...testApp.envForLogging, NODE_ENV: 'production', LOG_LEVEL: 'silent' });
      const production = createApp({ env, logger: createLogger('silent') });

      const response = await request(production)
        .post('/api/v1/auth/register')
        .set(HEADERS)
        .set('Origin', 'http://localhost:5173')
        .send({ name: 'Secure Student', email: `s-${Math.random().toString(36).slice(2)}@example.edu`, password: 'Passw0rd-long', college: 'Example College' });

      expect(response.status).toBe(201);
      expect(cookieOf(response)).toMatch(/;\s*Secure/i);
    });

    it('is removed on logout', async () => {
      const student = await newStudent(testApp);
      const response = await student.agent.post('/api/v1/auth/logout').set(HEADERS);
      expect(cookieOf(response)).toMatch(/Expires=Thu, 01 Jan 1970|Max-Age=0/i);
      expect((await student.agent.get('/api/v1/auth/me')).status).toBe(401);
    });
  });

  describe('session tokens', () => {
    const withToken = (token) => request(testApp.app).get('/api/v1/auth/me').set('Cookie', `${SESSION_COOKIE}=${token}`);
    const sign = (options = {}, secret = TEST_SECRET, claims = {}) => (userId) =>
      jwt.sign(claims, secret, { issuer: 'campusloop', subject: userId, expiresIn: 3600, algorithm: 'HS256', ...options });

    it('accepts a correctly signed token', async () => {
      const student = await newStudent(testApp);
      expect((await withToken(sign()(student.id))).status).toBe(200);
    });

    it.each([
      ['signed with a different secret', (id) => sign({}, 'x'.repeat(40))(id)],
      ['already expired', (id) => sign({ expiresIn: -10 })(id)],
      ['from a different issuer', (id) => sign({ issuer: 'someone-else' })(id)],
      ['using a different algorithm', (id) => sign({ algorithm: 'HS512' })(id)],
      ['with the signature stripped (alg none)', (id) => jwt.sign({ sub: id, iss: 'campusloop' }, '', { algorithm: 'none' })],
      ['without a subject', () => jwt.sign({}, TEST_SECRET, { issuer: 'campusloop', algorithm: 'HS256' })],
      ['for a user that does not exist', () => sign()('000000000000000000000000')],
      ['that is not a token at all', () => 'not.a.token'],
    ])('rejects a token %s', async (label, make) => {
      const student = await newStudent(testApp);
      expect((await withToken(make(student.id))).status).toBe(401);
    });

    it('stops working as soon as the account is deactivated', async () => {
      const student = await newStudent(testApp);
      expect((await student.agent.get('/api/v1/auth/me')).status).toBe(200);

      await User.updateOne({ _id: student.id }, { isActive: false });
      expect((await student.agent.get('/api/v1/auth/me')).status).toBe(401);
    });
  });

  describe('injection and malformed input', () => {
    it('does not let a login body smuggle in a Mongo operator', async () => {
      const response = await request(testApp.app)
        .post('/api/v1/auth/login')
        .set(HEADERS)
        .send({ email: { $gt: '' }, password: { $gt: '' } });
      expect(response.status).toBe(400);
    });

    it.each([
      ['search', '/api/v1/items?search[$ne]=x'],
      ['category', '/api/v1/items?category[$ne]=Books'],
      ['students', '/api/v1/students?department[$ne]=x'],
      ['notifications', '/api/v1/notifications?unread[$ne]=1'],
    ])('rejects an operator object in the %s query', async (label, url) => {
      const student = await newStudent(testApp);
      expect((await student.agent.get(url)).status).toBe(400);
    });

    it('answers malformed JSON with a safe message and no internals', async () => {
      const response = await request(testApp.app)
        .post('/api/v1/auth/login')
        .set(HEADERS)
        .set('Content-Type', 'application/json')
        .send('{"email": ');
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ success: false, message: 'Request body is not valid JSON', errors: [] });
    });

    it('refuses an oversized body', async () => {
      const response = await request(testApp.app)
        .post('/api/v1/auth/login')
        .set(HEADERS)
        .send({ email: 'a@b.co', password: 'x'.repeat(200_000) });
      expect(response.status).toBe(413);
      expect(JSON.stringify(response.body)).not.toMatch(/stack|node_modules/i);
    });

    it('gives unknown routes the standard error envelope', async () => {
      const response = await request(testApp.app).get('/api/v1/nothing-here');
      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ success: false, message: 'Resource not found' });
    });
  });

  describe('one student cannot reach another’s private data', () => {
    it('hides a request from outsiders on every route that takes its id', async () => {
      const lender = await newStudent(testApp);
      const borrower = await newStudent(testApp);
      const outsider = await newStudent(testApp);
      const item = await newListing(lender);
      const id = await approvedRequest(lender, borrower, item.id);

      const attempts = [
        outsider.agent.get(`/api/v1/requests/${id}`),
        outsider.agent.patch(`/api/v1/requests/${id}/decision`).set(HEADERS).send({ decision: 'rejected' }),
        outsider.agent.post(`/api/v1/requests/${id}/cancel`).set(HEADERS),
        outsider.agent.post(`/api/v1/requests/${id}/handover-confirmations`).set(HEADERS),
        outsider.agent.post(`/api/v1/requests/${id}/return-initiation`).set(HEADERS),
        outsider.agent.post(`/api/v1/requests/${id}/return-confirmations`).set(HEADERS),
      ];
      for (const response of await Promise.all(attempts)) expect(response.status).toBe(404);

      // The borrower, a real participant, still cannot make the lender's decision.
      const pending = await borrower.agent
        .post('/api/v1/requests')
        .set(HEADERS)
        .send({ itemId: item.id, startDate: dayISO(30), endDate: dayISO(32) });
      const decide = await borrower.agent
        .patch(`/api/v1/requests/${pending.body.data.request.id}/decision`)
        .set(HEADERS)
        .send({ decision: 'approved' });
      expect(decide.status).toBe(404);
    });

    it('keeps a request out of everyone else’s lists and dashboard', async () => {
      const lender = await newStudent(testApp);
      const borrower = await newStudent(testApp);
      const outsider = await newStudent(testApp);
      const item = await newListing(lender, 'Hidden From Outsiders');
      await approvedRequest(lender, borrower, item.id);

      for (const path of ['/requests/sent', '/requests/received', '/dashboard/summary', '/notifications']) {
        const body = JSON.stringify((await outsider.agent.get(`/api/v1${path}`)).body);
        expect(body, path).not.toContain('Hidden From Outsiders');
      }
    });

    it('never returns a password hash, even on the account’s own pages', async () => {
      const student = await newStudent(testApp);
      for (const path of ['/auth/me', '/users/me', `/students/${student.id}`, '/students']) {
        const body = JSON.stringify((await student.agent.get(`/api/v1${path}`)).body);
        expect(body, path).not.toMatch(/passwordHash|\$2[aby]\$/);
      }
    });
  });

  describe('logging', () => {
    it('never writes cookies, tokens or passwords to the log', async () => {
      const lines = [];
      const sink = new Writable({
        write(chunk, encoding, callback) {
          lines.push(chunk.toString());
          callback();
        },
      });
      const env = loadEnv({ ...testApp.envForLogging, LOG_LEVEL: 'info' });
      const app = createApp({ env, logger: createLogger('info', sink) });

      const secretToken = jwt.sign({}, TEST_SECRET, { issuer: 'campusloop', subject: '000000000000000000000000', algorithm: 'HS256' });
      await request(app).get('/api/v1/auth/me').set('Cookie', `${SESSION_COOKIE}=${secretToken}`).set('Authorization', 'Bearer top-secret-bearer');
      await request(app).post('/api/v1/auth/login').set(HEADERS).send({ email: 'someone@example.edu', password: 'Sup3r-secret-password' });

      const output = lines.join('');
      expect(output.length).toBeGreaterThan(0);
      expect(output).not.toContain(secretToken);
      expect(output).not.toContain('top-secret-bearer');
      expect(output).not.toContain('Sup3r-secret-password');
      expect(output).toContain('[Redacted]');
    });
  });

  describe('environment validation', () => {
    const valid = {
      CLIENT_ORIGIN: 'http://localhost:5173',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/x',
      JWT_SECRET: 'a'.repeat(32),
    };

    it('treats a blank optional setting as not set, so a copied .env.example still loads', () => {
      const env = loadEnv({ ...valid, RATE_LIMIT_SCALE: '', SESSION_TTL_HOURS: '', TRUST_PROXY_HOPS: '', PORT: '', LOG_LEVEL: '' });
      expect(env).toMatchObject({ RATE_LIMIT_SCALE: 1, SESSION_TTL_HOURS: 24, TRUST_PROXY_HOPS: 0, PORT: 5000, LOG_LEVEL: 'info' });
    });

    it('reports blank required settings as missing, in plain words', () => {
      const attempt = () => loadEnv({ ...valid, MONGODB_URI: '', JWT_SECRET: '' });
      expect(attempt).toThrow(/MONGODB_URI: is required: paste your MongoDB connection string/);
      expect(attempt).toThrow(/JWT_SECRET: is required: set it to 32 or more random characters/);
      expect(attempt).not.toThrow(/RATE_LIMIT_SCALE/);
    });

    it('accepts a complete configuration', () => {
      expect(loadEnv(valid)).toMatchObject({ PORT: 5000, SESSION_TTL_HOURS: 24, TRUST_PROXY_HOPS: 0 });
    });

    it.each([
      ['a missing secret', { JWT_SECRET: undefined }],
      ['a short secret', { JWT_SECRET: 'too-short' }],
      ['a missing database', { MONGODB_URI: undefined }],
      ['a database that is not MongoDB', { MONGODB_URI: 'postgres://localhost/x' }],
      ['a client origin that is not a URL', { CLIENT_ORIGIN: 'localhost' }],
      ['an out-of-range port', { PORT: '99999' }],
    ])('refuses to start with %s, without printing the secret', (label, change) => {
      const attempt = () => loadEnv({ ...valid, ...change });
      expect(attempt).toThrow(/Invalid environment configuration/);
      expect(() => loadEnv({ ...valid, ...change, JWT_SECRET: change.JWT_SECRET ?? 'short-but-secret' })).toThrow();
      try {
        loadEnv({ ...valid, JWT_SECRET: 'super-secret-value' });
      } catch (error) {
        expect(error.message).not.toContain('super-secret-value');
      }
    });
  });
});
