import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { validateQuery } from '../../middleware/validate.js';
import { notificationController } from './notification.controller.js';
import { notificationListQuerySchema } from './notification.validation.js';

export function createNotificationRoutes(env) {
  const auth = authenticate(env);
  const router = Router();

  // Always the live state of a student's own inbox: never cached.
  router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.get('/', auth, validateQuery(notificationListQuerySchema), notificationController.list);
  router.get('/unread-count', auth, notificationController.unreadCount);
  router.post('/read-all', auth, notificationController.markAllRead);
  router.patch('/:notificationId/read', auth, notificationController.markRead);

  return router;
}
