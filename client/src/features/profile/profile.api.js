import { http } from '../../lib/http.js';

export const updateProfile = (body) => http('/users/me', { method: 'PATCH', body }).then((data) => data.user);
