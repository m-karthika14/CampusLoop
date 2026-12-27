import bcrypt from 'bcryptjs';

import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';

const WORK_FACTOR = 12;
const DUPLICATE_KEY = 11000;

// Compared against when no account exists, so both failures take about the same time.
const unusedHash = bcrypt.hashSync('no-such-account', WORK_FACTOR);

export async function registerUser({ password, ...profile }) {
  const passwordHash = await bcrypt.hash(password, WORK_FACTOR);
  try {
    return await User.create({ ...profile, passwordHash });
  } catch (error) {
    if (error.code === DUPLICATE_KEY) {
      throw new ApiError(409, 'An account with this email already exists', {
        code: 'DUPLICATE_RESOURCE',
        errors: [{ field: 'email', message: 'This email is already registered' }],
      });
    }
    throw error;
  }
}

export async function verifyCredentials({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? unusedHash);

  if (!user || !matches || !user.isActive) {
    throw new ApiError(401, 'Email or password is incorrect', { code: 'UNAUTHENTICATED' });
  }
  return user;
}
