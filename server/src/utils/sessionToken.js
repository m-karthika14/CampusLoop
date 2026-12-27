import jwt from 'jsonwebtoken';

const ALGORITHM = 'HS256';
const ISSUER = 'campusloop';

export function createSessionToken(userId, { JWT_SECRET, SESSION_TTL_HOURS }) {
  return jwt.sign({}, JWT_SECRET, {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    subject: String(userId),
    expiresIn: SESSION_TTL_HOURS * 3600,
  });
}

/** Returns the user id, or null when the token is missing, forged or expired. */
export function readSessionToken(token, { JWT_SECRET }) {
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: [ALGORITHM], issuer: ISSUER }).sub ?? null;
  } catch {
    return null;
  }
}
