import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { dashboardController } from './dashboard.controller.js';

export function createDashboardRoutes(env) {
  const router = Router();

  router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  router.get('/summary', authenticate(env), dashboardController.summary);

  return router;
}
