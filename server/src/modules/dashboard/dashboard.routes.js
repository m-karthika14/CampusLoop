import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { dashboardController } from './dashboard.controller.js';

export function createDashboardRoutes(env) {
  const router = Router();

  router.get('/summary', authenticate(env), dashboardController.summary);

  return router;
}
