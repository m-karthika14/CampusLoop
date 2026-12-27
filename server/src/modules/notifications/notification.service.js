import mongoose from 'mongoose';

import { BorrowRequest } from '../../models/BorrowRequest.model.js';
import { Notification } from '../../models/Notification.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { paginationMeta } from '../../utils/pagination.js';

const shortDate = (date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * Who hears about each request event, and what they are told. Centralised here so no route
 * handler ever builds a notification itself. The text carries names, an item title and
 * dates only: nothing private (no email, no message body).
 */
const REQUEST_EVENTS = {
  request_received: {
    recipient: (request) => request.lender,
    message: (request) =>
      `${request.borrower.name} asked to borrow your ${request.item.title} (${shortDate(request.startDate)} – ${shortDate(request.endDate)})`,
  },
  request_approved: {
    recipient: (request) => request.borrower,
    message: (request) => `${request.lender.name} approved your request for ${request.item.title}`,
  },
  request_rejected: {
    recipient: (request) => request.borrower,
    message: (request) => `${request.lender.name} declined your request for ${request.item.title}`,
  },
  request_cancelled: {
    recipient: (request) => request.lender,
    message: (request) => `${request.borrower.name} cancelled their request for ${request.item.title}`,
  },
};

/**
 * Records a request event for the person it concerns. Pass the surrounding `session` so the
 * notification commits atomically with the change that caused it. Idempotent: a repeated
 * event for the same request and recipient is ignored instead of delivered twice (an upsert,
 * not a duplicate-key error, because an error would abort the whole transaction).
 */
export async function notifyRequestEvent(type, requestId, { session } = {}) {
  const event = REQUEST_EVENTS[type];
  if (!event) throw new Error(`Unknown request notification type: ${type}`);

  const request = await BorrowRequest.findById(requestId)
    .populate([
      { path: 'item', select: 'title' },
      { path: 'borrower', select: 'name' },
      { path: 'lender', select: 'name' },
    ])
    .session(session ?? null);
  if (!request) return;

  const recipient = event.recipient(request)._id;
  await Notification.updateOne(
    { dedupeKey: `${type}:${request._id}:${recipient}` },
    {
      $setOnInsert: {
        recipient,
        type,
        message: event.message(request).slice(0, 240),
        resourceType: 'request',
        resourceId: request._id,
        dedupeKey: `${type}:${request._id}:${recipient}`,
      },
    },
    { upsert: true, session },
  );
}

export const countUnread = (userId) => Notification.countDocuments({ recipient: userId, readAt: null });

export async function listNotifications(userId, { page, limit, unread }) {
  const filter = { recipient: userId, ...(unread && { readAt: null }) };
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Notification.countDocuments(filter),
    countUnread(userId),
  ]);
  return { notifications, unreadCount, meta: paginationMeta({ page, limit, total }) };
}

export async function markNotificationRead(notificationId, userId) {
  const notFound = () => new ApiError(404, 'Notification not found', { code: 'NOT_FOUND' });
  if (!mongoose.isValidObjectId(notificationId)) throw notFound();

  // Scoped to the recipient in the query itself, so another student's id is simply "not found".
  const notification = await Notification.findOne({ _id: notificationId, recipient: userId });
  if (!notification) throw notFound();

  if (!notification.readAt) {
    notification.readAt = new Date();
    await notification.save();
  }
  return notification;
}

export async function markAllRead(userId) {
  const result = await Notification.updateMany({ recipient: userId, readAt: null }, { readAt: new Date() });
  return result.modifiedCount;
}
