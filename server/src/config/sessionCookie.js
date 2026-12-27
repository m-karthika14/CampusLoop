export const SESSION_COOKIE = 'campusloop_session';

export function sessionCookieOptions(env) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}
