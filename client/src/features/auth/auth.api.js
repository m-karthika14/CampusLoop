import { http } from '../../lib/http.js';

export const getCurrentUser = () => http('/auth/me').then((data) => data.user);
export const register = (body) => http('/auth/register', { method: 'POST', body }).then((data) => data.user);
export const login = (body) => http('/auth/login', { method: 'POST', body }).then((data) => data.user);
export const logout = () => http('/auth/logout', { method: 'POST' });
