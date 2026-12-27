import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Cookies are sent automatically, so state-changing requests must also prove they come from our app:
 * a custom header (another site cannot add it without a CORS preflight) and, when present, our Origin.
 */
export function csrfProtection(clientOrigin) {
  const allowedOrigin = new URL(clientOrigin).origin;

  return (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) return next();

    const origin = req.get('Origin');
    const trusted = req.get('X-Requested-With') === 'campusloop' && (!origin || origin === allowedOrigin);
    if (!trusted) throw new ApiError(403, 'Request blocked', { code: 'FORBIDDEN' });

    return next();
  };
}
