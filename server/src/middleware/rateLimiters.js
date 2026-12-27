import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const limiter = (options) =>
  rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message: 'Too many attempts. Please try again later.', errors: [] },
    ...options,
  });

// Runs before validation, so the value can be anything: accept only strings and bound the key size.
const emailKey = (email) => (typeof email === 'string' ? email.trim().toLowerCase().slice(0, 254) : '');

const failedLogins = { windowMs: 15 * 60 * 1000, skipSuccessfulRequests: true };

/**
 * A fresh set per app instance, so counters are never shared between instances.
 *
 * env.RATE_LIMIT_SCALE (default 1, real limits) lets a test raise these rather than
 * remove them: a single integration-test file can legitimately register far more than
 * 30 distinct students (one per scenario, for multi-party workflows), which has nothing
 * to do with the abuse this limiter guards against in production.
 */
export function createRateLimiters(env) {
  const scale = env.RATE_LIMIT_SCALE;

  return {
    // Smart Match runs several queries per call, so it gets its own, tighter ceiling.
    matching: limiter({ windowMs: 60 * 1000, limit: 30 * scale }),
    register: limiter({ windowMs: 60 * 60 * 1000, limit: 30 * scale }),
    login: [
      // Caps guessing across many accounts from one address.
      limiter({ ...failedLogins, limit: 100 * scale }),
      // Keyed by address and email, so users behind one proxy address do not lock each other out.
      limiter({
        ...failedLogins,
        limit: 10 * scale,
        keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${emailKey(req.body?.email)}`,
      }),
    ],
  };
}
