import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_ORIGIN: z.string({ error: 'is required (see server/.env.example)' }).url('must be a web address such as http://localhost:5173'),
  MONGODB_URI: z
    .string({ error: 'is required: paste your MongoDB connection string into server/.env' })
    .regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string starting with mongodb:// or mongodb+srv://'),
  JWT_SECRET: z
    .string({ error: 'is required: set it to 32 or more random characters in server/.env' })
    .min(32, 'must be at least 32 characters'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(24),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  // Not a production setting: lets an integration-test file register far more students
  // than the real register/login limits allow, without weakening those limits themselves.
  // Left at 1 (real limits) for any test that means to exercise rate limiting itself.
  RATE_LIMIT_SCALE: z.coerce.number().int().min(1).max(10_000).default(1),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
});

/**
 * A line like `RATE_LIMIT_SCALE=` in a .env file arrives as an empty string. For an optional
 * setting that means "not set", so it must fall back to the default rather than fail. Required
 * settings left blank are then reported as missing.
 */
const withoutBlanks = (source) => Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));

export function loadEnv(source = process.env) {
  const result = envSchema.safeParse(withoutBlanks(source));
  if (!result.success) {
    // Report variable names and reasons only, never values.
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
  }
  return Object.freeze(result.data);
}
