import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { itemController } from './item.controller.js';
import { createItemSchema, exploreQuerySchema, statusSchema, updateItemSchema } from './item.validation.js';

export function createItemRoutes(env) {
  const auth = authenticate(env);
  const router = Router();

  router.get('/', auth, validateQuery(exploreQuerySchema), itemController.explore);
  router.post('/', auth, validateBody(createItemSchema), itemController.create);
  router.get('/:itemId', auth, itemController.detail);
  router.patch('/:itemId', auth, validateBody(updateItemSchema), itemController.update);
  router.patch('/:itemId/status', auth, validateBody(statusSchema), itemController.setStatus);
  router.delete('/:itemId', auth, itemController.remove);

  // Does not fit the /items collection; small enough not to warrant its own module yet.
  const myItemsRoute = [auth, itemController.myItems];

  return { itemsRouter: router, myItemsRoute };
}
