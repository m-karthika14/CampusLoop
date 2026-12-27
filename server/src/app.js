import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';

import { corsOptions } from './config/cors.js';
import { csrfProtection } from './middleware/csrfProtection.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { requestId } from './middleware/requestId.js';
import { createDashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { createItemRoutes } from './modules/items/item.routes.js';
import { createMatchingRoutes } from './modules/matching/matching.routes.js';
import { createNotificationRoutes } from './modules/notifications/notification.routes.js';
import { createReviewRoutes } from './modules/reviews/review.routes.js';
import { createRequestRoutes } from './modules/requests/request.routes.js';
import { createUserRoutes } from './modules/users/user.routes.js';

export function createApp({ env, logger }) {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.use(requestId);
  app.use(pinoHttp({ logger, genReqId: (req) => req.id }));
  app.use(helmet());
  app.use(cors(corsOptions(env.CLIENT_ORIGIN)));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(csrfProtection(env.CLIENT_ORIGIN));

  const { itemsRouter, myItemsRoute } = createItemRoutes(env);
  const { usersRouter, studentsRouter } = createUserRoutes(env);

  // Everything here is personal to the signed-in student (or reflects live state), so no
  // browser, proxy or CDN may keep a copy of any API response.
  app.use('/api/v1', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', createAuthRouter(env));
  app.use('/api/v1/items', itemsRouter);
  app.get('/api/v1/users/me/items', ...myItemsRoute);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/students', studentsRouter);
  app.use('/api/v1/requests', createRequestRoutes(env));
  app.use('/api/v1/matching', createMatchingRoutes(env));
  app.use('/api/v1/reviews', createReviewRoutes(env));
  app.use('/api/v1/notifications', createNotificationRoutes(env));
  app.use('/api/v1/dashboard', createDashboardRoutes(env));

  app.use(notFound);
  app.use(errorHandler(logger));

  return app;
}
