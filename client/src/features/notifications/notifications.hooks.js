import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notifications.api.js';

const UNREAD_KEY = ['notifications', 'unread'];

/** Polled, so a request made by someone else shows up here without a reload. */
export const useUnreadCount = () =>
  useQuery({
    queryKey: UNREAD_KEY,
    queryFn: getUnreadCount,
    refetchInterval: 30_000,
    refetchOnWindowFocus: 'always',
    retry: (count, error) => error.status !== 401 && count < 2,
  });

export const useNotifications = (params) =>
  useQuery({
    queryKey: ['notifications', 'list', params],
    queryFn: () => listNotifications(params),
    placeholderData: keepPreviousData,
  });

function useReadMutation(mutationFn, patchCaches) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    // Shown as read straight away; the refetch afterwards makes the server the final word.
    onMutate: async (variable) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      patchCaches(queryClient, variable);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export const useMarkRead = () =>
  useReadMutation(markNotificationRead, (queryClient, id) => {
    let wasUnread = false;
    queryClient.setQueriesData({ queryKey: ['notifications', 'list'] }, (old) => {
      if (!old) return old;
      const target = old.notifications.find((entry) => entry.id === id);
      if (target && !target.read) wasUnread = true;
      return {
        ...old,
        unreadCount: wasUnread ? Math.max(0, old.unreadCount - 1) : old.unreadCount,
        notifications: old.notifications.map((entry) => (entry.id === id ? { ...entry, read: true } : entry)),
      };
    });
    if (wasUnread) queryClient.setQueryData(UNREAD_KEY, (count) => Math.max(0, (count ?? 1) - 1));
  });

export const useMarkAllRead = () =>
  useReadMutation(markAllNotificationsRead, (queryClient) => {
    queryClient.setQueriesData({ queryKey: ['notifications', 'list'] }, (old) =>
      old && { ...old, unreadCount: 0, notifications: old.notifications.map((entry) => ({ ...entry, read: true })) },
    );
    queryClient.setQueryData(UNREAD_KEY, 0);
  });
