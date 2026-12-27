import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  cancelRequest,
  confirmHandover,
  confirmReturn,
  createRequest,
  decideRequest,
  getRequest,
  initiateReturn,
  listReceivedRequests,
  listSentRequests,
} from './requests.api.js';

export const useRequest = (requestId) =>
  useQuery({ queryKey: ['requests', 'detail', requestId], queryFn: () => getRequest(requestId), refetchOnWindowFocus: 'always' });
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
      // A finished loan changes a student's loan count on their profile.
      queryClient.invalidateQueries({ queryKey: ['students'] });
    },
  });
}

export const useCreateRequest = () => useRequestMutation(createRequest);
export const useDecideRequest = (requestId) => useRequestMutation((decision) => decideRequest(requestId, decision));
export const useCancelRequest = (requestId) => useRequestMutation(() => cancelRequest(requestId));
export const useConfirmHandover = (requestId) => useRequestMutation(() => confirmHandover(requestId));
export const useInitiateReturn = (requestId) => useRequestMutation(() => initiateReturn(requestId));
export const useConfirmReturn = (requestId) => useRequestMutation(() => confirmReturn(requestId));
