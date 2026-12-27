import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { loadEnv } from './config/env.js';
import { createLogger } from './config/logger.js';

const env = loadEnv();
const logger = createLogger(env.LOG_LEVEL);

await connectDatabase(env.MONGODB_URI);

const server = createApp({ env, logger }).listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info({ port: env.PORT }, 'Server listening');
});

function shutdown(signal) {
  logger.info({ signal }, 'Shutting down');
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => shutdown(signal));
}
