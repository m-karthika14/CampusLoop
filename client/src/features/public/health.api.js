import { http } from '../../lib/http.js';

export function getHealth() {
  return http('/health');
}
