import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createReview, listStudentReviews } from './reviews.api.js';

export const useStudentReviews = (studentId, params) =>
  useQuery({
    queryKey: ['students', 'reviews', studentId, params],
    queryFn: () => listStudentReviews(studentId, params),
    placeholderData: keepPreviousData,
  });

export function useCreateReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createReview,
    onSuccess: () => {
      // The loan page, the reviewed student's profile and ratings, and the notification all change.
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
