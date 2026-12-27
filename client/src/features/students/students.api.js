import { http } from '../../lib/http.js';

export function listStudents(params) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
  );
  return http(`/students?${query}`);
}

export const getStudent = (studentId) => http(`/students/${studentId}`);
