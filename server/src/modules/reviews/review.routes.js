import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { validateBody } from '../../middleware/validate.js';
import { reviewController } from './review.controller.js';
import { createReviewSchema } from './review.validation.js';

export function createReviewRoutes(env) {
  const router = Router();
  router.post('/', authenticate(env), validateBody(createReviewSchema), reviewController.create);
  return router;
}
