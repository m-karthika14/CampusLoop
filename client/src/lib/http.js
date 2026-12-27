const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export class HttpError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.errors = errors;
  }
}

export async function http(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: {
        // A custom header cannot be sent cross-site without a CORS preflight.
        'X-Requested-With': 'campusloop',
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new HttpError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    throw new HttpError(response.status, payload?.message ?? 'Something went wrong', payload?.errors);
  }
  return payload.data;
}
