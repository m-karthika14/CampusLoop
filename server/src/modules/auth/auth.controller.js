import { SESSION_COOKIE, sessionCookieOptions } from '../../config/sessionCookie.js';
import { createSessionToken } from '../../utils/sessionToken.js';
import { toCurrentUser } from './auth.dto.js';
import { registerUser, verifyCredentials } from './auth.service.js';

export function createAuthController(env) {
  function startSession(res, user, status) {
    res.cookie(SESSION_COOKIE, createSessionToken(user._id, env), {
      ...sessionCookieOptions(env),
      maxAge: env.SESSION_TTL_HOURS * 3600 * 1000,
    });
    res.status(status).json({ success: true, data: { user: toCurrentUser(user) } });
  }

  return {
    async register(req, res) {
      startSession(res, await registerUser(req.body), 201);
    },
    async login(req, res) {
      startSession(res, await verifyCredentials(req.body), 200);
    },
    logout(req, res) {
      res.clearCookie(SESSION_COOKIE, sessionCookieOptions(env));
      res.status(204).end();
    },
    me(req, res) {
      res.json({ success: true, data: { user: toCurrentUser(req.user) } });
    },
  };
}
