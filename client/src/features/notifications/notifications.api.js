import { http } from '../../lib/http.js';

export function listNotifications(params) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== '' && value !== false),
  );
  return http(`/notifications?${query}`);
}

export const getUnreadCount = () => http('/notifications/unread-count').then((data) => data.unreadCount);
export const markNotificationRead = (id) => http(`/notifications/${id}/read`, { method: 'PATCH' });
export const markAllNotificationsRead = () => http('/notifications/read-all', { method: 'POST' });
