import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { loadEnv } from '../config/env.js';
import { startTestApp } from './setup.js';

describe('application foundation', () => {
  let testApp;

  beforeAll(async () => {
    testApp = await startTestApp();
  });

  afterAll(async () => {
    await testApp?.stop();
  });

  it('reports a healthy service with a connected database', async () => {
    const response = await request(testApp.app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ success: true, data: { database: 'connected' } });
    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('returns the error envelope for unknown routes', async () => {
    const response = await request(testApp.app).get('/api/v1/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Resource not found', errors: [] });
  });

  it('rejects malformed JSON without leaking details', async () => {
    const response = await request(testApp.app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{not json');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Request body is not valid JSON');
  });

  it('does not allow other origins through CORS', async () => {
    const response = await request(testApp.app).get('/api/v1/health').set('Origin', 'https://evil.example');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('fails fast on missing configuration', () => {
    expect(() => loadEnv({})).toThrow(/CLIENT_ORIGIN/);
  });
});
