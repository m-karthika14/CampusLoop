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
    recipients: (request) => [request.lender],
    message: (request) =>
      `${request.borrower.name} asked to borrow your ${request.item.title} (${shortDate(request.startDate)} – ${shortDate(request.endDate)})`,
  },
  request_approved: {
    recipients: (request) => [request.borrower],
    message: (request) => `${request.lender.name} approved your request for ${request.item.title}`,
  },
  request_rejected: {
    recipients: (request) => [request.borrower],
    message: (request) => `${request.lender.name} declined your request for ${request.item.title}`,
  },
  request_cancelled: {
    recipients: (request) => [request.lender],
    message: (request) => `${request.borrower.name} cancelled their request for ${request.item.title}`,
  },
  handover_confirmed: {
    recipients: (request) => [request.lender, request.borrower],
    message: (request, recipient) =>
      String(recipient._id) === String(request.lender._id)
        ? `Handover of ${request.item.title} to ${request.borrower.name} is confirmed by both of you`
        : `Handover of ${request.item.title} from ${request.lender.name} is confirmed by both of you`,
  },
  return_initiated: {
    recipients: (request) => [request.lender],
    message: (request) => `${request.borrower.name} says ${request.item.title} is back. Please confirm you have it`,
  },
  transaction_completed: {
    recipients: (request) => [request.lender, request.borrower],
    message: (request, recipient) =>
      String(recipient._id) === String(request.lender._id)
        ? `${request.item.title} is back with you. The loan to ${request.borrower.name} is complete`
        : `Your loan of ${request.item.title} from ${request.lender.name} is complete. How did it go?`,
  },
};

/**
 * Records one notification. Idempotent: the same event for the same recipient is ignored
 * the second time (an upsert, not a duplicate-key error, because an error would abort the
 * whole transaction it is part of).
 */
async function deliver({ type, recipient, message, resourceType, resourceId, session }) {
  const dedupeKey = `${type}:${resourceId}:${recipient}`;
  await Notification.updateOne(
    { dedupeKey },
    {
      $setOnInsert: {
        recipient,
        type,
        message: message.slice(0, 240),
        resourceType,
        resourceId,
        dedupeKey,
      },
    },
    { upsert: true, session },
  );
}

/**
 * Records a request event for the people it concerns. Pass the surrounding `session` so the
 * notifications commit atomically with the change that caused them.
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

  for (const recipient of event.recipients(request)) {
    await deliver({
      type,
      recipient: recipient._id,
      message: event.message(request, recipient),
      resourceType: 'request',
      resourceId: request._id,
      session,
    });
  }
}

/** Tells a student they have been reviewed. Names the reviewer and the stars, never the comment. */
export async function notifyReviewReceived(review, reviewerName, { session } = {}) {
  const stars = `${review.rating} ${review.rating === 1 ? 'star' : 'stars'}`;
  await deliver({
    type: 'review_received',
    recipient: review.reviewee,
    message: `${reviewerName} gave you ${stars}`,
    resourceType: 'review',
    resourceId: review._id,
    session,
  });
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
