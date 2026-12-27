import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { createRateLimiters } from '../../middleware/rateLimiters.js';
import { validateBody } from '../../middleware/validate.js';
import { matchingController } from './matching.controller.js';
import { matchSearchSchema } from './matching.validation.js';

export function createMatchingRoutes(env) {
  const router = Router();
  const limits = createRateLimiters(env);

  router.post('/search', authenticate(env), limits.matching, validateBody(matchSearchSchema), matchingController.search);
  return router;
}
