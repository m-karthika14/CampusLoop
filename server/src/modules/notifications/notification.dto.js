/** A student's own notification. Never exposes the recipient or the dedupe key. */
export function toNotification(notification) {
  return {
    id: String(notification._id),
    type: notification.type,
    message: notification.message,
    resourceType: notification.resourceType ?? null,
    resourceId: notification.resourceId ? String(notification.resourceId) : null,
    read: Boolean(notification.readAt),
    createdAt: notification.createdAt,
  };
}
