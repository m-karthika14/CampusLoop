import { SESSION_COOKIE } from '../config/sessionCookie.js';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { readSessionToken } from '../utils/sessionToken.js';

export function authenticate(env) {
  return async (req, res, next) => {
    const userId = readSessionToken(req.cookies?.[SESSION_COOKIE], env);
    const user = userId && (await User.findById(userId));

    if (!user || !user.isActive) {
      throw new ApiError(401, 'Please log in to continue', { code: 'UNAUTHENTICATED' });
    }

    req.user = user;
    next();
  };
}
