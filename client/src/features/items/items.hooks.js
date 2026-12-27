import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createItem, deleteItem, setItemStatus, updateItem } from './items.api.js';

function useInvalidatingMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export const useCreateItem = () => useInvalidatingMutation(createItem);
export const useUpdateItem = (itemId) => useInvalidatingMutation((body) => updateItem(itemId, body));
export const useSetItemStatus = (itemId) => useInvalidatingMutation((status) => setItemStatus(itemId, status));
export const useDeleteItem = (itemId) => useInvalidatingMutation(() => deleteItem(itemId));
