import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { requestController } from './request.controller.js';
import { createRequestSchema, decisionSchema, requestListQuerySchema } from './request.validation.js';

export function createRequestRoutes(env) {
  const auth = authenticate(env);
  const router = Router();

  router.post('/', auth, validateBody(createRequestSchema), requestController.create);
  router.get('/sent', auth, validateQuery(requestListQuerySchema), requestController.sent);
  router.get('/received', auth, validateQuery(requestListQuerySchema), requestController.received);
  router.get('/:requestId', auth, requestController.detail);
  router.patch('/:requestId/decision', auth, validateBody(decisionSchema), requestController.decide);
  router.post('/:requestId/cancel', auth, requestController.cancel);
  router.post('/:requestId/handover-confirmations', auth, requestController.confirmHandover);
  router.post('/:requestId/return-initiation', auth, requestController.initiateReturn);
  router.post('/:requestId/return-confirmations', auth, requestController.confirmReturn);

  return router;
}
