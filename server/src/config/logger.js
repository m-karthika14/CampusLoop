import pino from 'pino';

/** `destination` is only for tests that need to read what was logged. */
export function createLogger(level, destination) {
  return pino(
    {
      level,
      redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
    },
    destination,
  );
}
