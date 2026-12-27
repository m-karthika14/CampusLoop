import { MongoMemoryReplSet } from 'mongodb-memory-server';

import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { loadEnv } from '../config/env.js';
import { createLogger } from '../config/logger.js';

export async function startTestApp() {
  const replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const env = loadEnv({
    NODE_ENV: 'test',
    CLIENT_ORIGIN: 'http://localhost:5173',
    MONGODB_URI: replicaSet.getUri('campusloop-test'),
    LOG_LEVEL: 'silent',
  });
  await connectDatabase(env.MONGODB_URI);

  return {
    app: createApp({ env, logger: createLogger(env.LOG_LEVEL) }),
    async stop() {
      await disconnectDatabase();
      await replicaSet.stop();
    },
  };
}
