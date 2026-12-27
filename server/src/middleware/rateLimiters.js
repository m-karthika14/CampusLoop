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

/** A fresh set per app instance, so counters are never shared between instances. */
export function createRateLimiters() {
  return {
    register: limiter({ windowMs: 60 * 60 * 1000, limit: 30 }),
    login: [
      // Caps guessing across many accounts from one address.
      limiter({ ...failedLogins, limit: 100 }),
      // Keyed by address and email, so users behind one proxy address do not lock each other out.
      limiter({
        ...failedLogins,
        limit: 10,
        keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${emailKey(req.body?.email)}`,
      }),
    ],
  };
}
