import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { reviewController } from '../reviews/review.controller.js';
import { reviewListQuerySchema } from '../reviews/review.validation.js';
import { userController } from './user.controller.js';
import { directoryQuerySchema, updateProfileSchema } from './user.validation.js';

export function createUserRoutes(env) {
  const auth = authenticate(env);

  const usersRouter = Router();
  usersRouter.get('/me', auth, userController.me);
  usersRouter.patch('/me', auth, validateBody(updateProfileSchema), userController.updateMe);

  const studentsRouter = Router();
  studentsRouter.get('/', auth, validateQuery(directoryQuerySchema), userController.directory);
  studentsRouter.get('/:studentId/reviews', auth, validateQuery(reviewListQuerySchema), reviewController.listForStudent);
  studentsRouter.get('/:studentId', auth, userController.studentProfile);

  return { usersRouter, studentsRouter };
}
