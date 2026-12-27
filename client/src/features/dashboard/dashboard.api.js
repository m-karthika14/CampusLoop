import { http } from '../../lib/http.js';

export const getDashboardSummary = () => http('/dashboard/summary');
