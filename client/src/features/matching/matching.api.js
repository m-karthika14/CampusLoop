import { http } from '../../lib/http.js';

export const searchMatches = (body) => http('/matching/search', { method: 'POST', body });
