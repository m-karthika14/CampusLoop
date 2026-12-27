import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { loadEnv } from '../config/env.js';
import { createLogger } from '../config/logger.js';

export const TEST_SECRET = 'integration-test-secret-not-used-anywhere-else';

export async function startTestApp(envOverrides = {}) {
  const replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const env = loadEnv({
    NODE_ENV: 'test',
    CLIENT_ORIGIN: 'http://localhost:5173',
    MONGODB_URI: replicaSet.getUri('campusloop-test'),
    LOG_LEVEL: 'silent',
    JWT_SECRET: TEST_SECRET,
    ...envOverrides,
  });
  await connectDatabase(env.MONGODB_URI);
  // Unique indexes must exist before duplicate-key behaviour can be tested.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  return {
    // Lets a test build a second app from the same configuration with its own logger.
    envForLogging: {
      NODE_ENV: 'test',
      CLIENT_ORIGIN: env.CLIENT_ORIGIN,
      MONGODB_URI: env.MONGODB_URI,
      JWT_SECRET: env.JWT_SECRET,
      RATE_LIMIT_SCALE: String(env.RATE_LIMIT_SCALE),
    },
    app: createApp({ env, logger: createLogger(env.LOG_LEVEL) }),
    async stop() {
      await disconnectDatabase();
      await replicaSet.stop();
    },
  };
}
