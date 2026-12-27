import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { cancelRequest, createRequest, decideRequest, listReceivedRequests, listSentRequests } from './requests.api.js';

export const useSentRequests = () => useQuery({ queryKey: ['requests', 'sent'], queryFn: listSentRequests });
export const useReceivedRequests = () =>
  useQuery({ queryKey: ['requests', 'received'], queryFn: listReceivedRequests });

function useRequestMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // A decision/cancellation can also change whether the item is bookable (Explore/detail).
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export const useCreateRequest = () => useRequestMutation(createRequest);
export const useDecideRequest = (requestId) => useRequestMutation((decision) => decideRequest(requestId, decision));
export const useCancelRequest = (requestId) => useRequestMutation(() => cancelRequest(requestId));
