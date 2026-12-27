import { toNotification } from './notification.dto.js';
import { countUnread, listNotifications, markAllRead, markNotificationRead } from './notification.service.js';

export const notificationController = {
  async list(req, res) {
    const { notifications, unreadCount, meta } = await listNotifications(req.user._id, req.validatedQuery);
    res.json({ success: true, data: { notifications: notifications.map(toNotification), unreadCount, ...meta } });
  },

  async unreadCount(req, res) {
    res.json({ success: true, data: { unreadCount: await countUnread(req.user._id) } });
  },

  async markRead(req, res) {
    const notification = await markNotificationRead(req.params.notificationId, req.user._id);
    res.json({
      success: true,
      data: { notification: toNotification(notification), unreadCount: await countUnread(req.user._id) },
    });
  },

  async markAllRead(req, res) {
    const updated = await markAllRead(req.user._id);
    res.json({ success: true, data: { updated, unreadCount: 0 } });
  },
};
