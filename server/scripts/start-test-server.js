// Starts the API against a throwaway in-memory replica set, for Playwright.
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });

Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: replicaSet.getUri('campusloop-e2e'),
  LOG_LEVEL: 'warn',
  JWT_SECRET: 'end-to-end-test-secret-not-used-anywhere-else',
});

await import('../src/server.js');
