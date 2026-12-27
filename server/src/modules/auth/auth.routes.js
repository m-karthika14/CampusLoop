import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { createRateLimiters } from '../../middleware/rateLimiters.js';
import { validateBody } from '../../middleware/validate.js';
import { createAuthController } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.validation.js';

export function createAuthRouter(env) {
  const router = Router();
  const controller = createAuthController(env);
  const limits = createRateLimiters(env);

  router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.post('/register', limits.register, validateBody(registerSchema), controller.register);
  router.post('/login', limits.login, validateBody(loginSchema), controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', authenticate(env), controller.me);

  return router;
}
