import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';

import { corsOptions } from './config/cors.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { requestId } from './middleware/requestId.js';
import { healthRouter } from './modules/health/health.routes.js';

export function createApp({ env, logger }) {
  const app = express();

  app.use(requestId);
  app.use(pinoHttp({ logger, genReqId: (req) => req.id }));
  app.use(helmet());
  app.use(cors(corsOptions(env.CLIENT_ORIGIN)));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/v1/health', healthRouter);

  app.use(notFound);
  app.use(errorHandler(logger));

  return app;
}
