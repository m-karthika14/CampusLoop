import { QueryCache, QueryClient } from '@tanstack/react-query';

import { queryKeys } from '../lib/queryKeys.js';

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // Any 401 means the session may be gone: re-check who is signed in.
    onError: (error) => {
      if (error.status === 401) queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
    },
  }),
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});
