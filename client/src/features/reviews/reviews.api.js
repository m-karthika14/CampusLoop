import { http } from '../../lib/http.js';

export const createReview = (body) => http('/reviews', { method: 'POST', body }).then((data) => data.review);

export function listStudentReviews(studentId, params) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''));
  return http(`/students/${studentId}/reviews?${query}`);
}
