import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '../../lib/queryKeys.js';
import { getCurrentUser, login, logout, register } from './auth.api.js';

/** `data` is the signed-in user, or null when signed out. */
export function useCurrentUser() {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: queryKeys.currentUser,
    // Notice an ended session as soon as the user returns to the tab, even if the cache is fresh.
    refetchOnWindowFocus: 'always',
    queryFn: async () => {
      try {
        return await getCurrentUser();
      } catch (error) {
        if (error.status !== 401) throw error;
        if (queryClient.getQueryData(queryKeys.currentUser)) {
          queryClient.setQueryData(queryKeys.authNotice, 'Your session has ended. Please log in again.');
        }
        return null;
      }
    },
  });
}

function useStartSession(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (user) => {
      queryClient.removeQueries({ queryKey: queryKeys.authNotice });
      queryClient.setQueryData(queryKeys.currentUser, user);
    },
  });
}

export const useLogin = () => useStartSession(login);
export const useRegister = () => useStartSession(register);

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // Drop everything that belonged to the previous user.
      queryClient.removeQueries({ predicate: (query) => query.queryKey[1] !== 'currentUser' });
      queryClient.setQueryData(queryKeys.currentUser, null);
    },
  });
}
