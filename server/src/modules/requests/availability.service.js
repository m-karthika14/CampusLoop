import { BLOCKING_REQUEST_STATUSES } from '../../constants/request.constants.js';
import { BorrowRequest } from '../../models/BorrowRequest.model.js';
import { rangesOverlap } from '../../utils/dateRange.js';

/**
 * Shared by request approval and Smart Match: true if any request in a blocking
 * status overlaps the given range for this item. Pass `session` to make the check part of
 * an ongoing transaction, and `excludeRequestId` to ignore the request being decided on.
 */
export async function hasBlockingConflict({ item, startDate, endDate, excludeRequestId, session }) {
  const candidates = await BorrowRequest.find({
    item,
    status: { $in: BLOCKING_REQUEST_STATUSES },
    ...(excludeRequestId && { _id: { $ne: excludeRequestId } }),
  })
    .session(session ?? null)
    .select('startDate endDate');

  return candidates.some((candidate) => rangesOverlap(startDate, endDate, candidate.startDate, candidate.endDate));
}

/**
 * Ids of items with a blocking booking that overlaps [startDate, endDate). This is the
 * overlap rule of rangesOverlap() written as a database filter, so Explore can leave these
 * items out *before* it paginates and counts, instead of filtering a page afterwards.
 */
export function findBlockedItemIds({ startDate, endDate }) {
  return BorrowRequest.distinct('item', {
    status: { $in: BLOCKING_REQUEST_STATUSES },
    startDate: { $lt: endDate },
    endDate: { $gt: startDate },
  });
}

export async function itemHasBlockingBooking(itemId) {
  return hasBlockingConflict({ item: itemId, startDate: new Date(0), endDate: new Date('9999-12-31') });
}

/**
 * For many items at once: which are blocked for the range (a blocking-status request
 * overlaps) and which are merely contested (a pending request overlaps, which does not
 * block anything but is worth telling a borrower). Uses the same overlap rule as
 * hasBlockingConflict, so Smart Match and approval can never disagree.
 */
export async function findBookingStatuses({ itemIds, startDate, endDate }) {
  const blocked = new Set();
  const contested = new Set();
  if (itemIds.length === 0) return { blocked, contested };

  const requests = await BorrowRequest.find({
    item: { $in: itemIds },
    status: { $in: [...BLOCKING_REQUEST_STATUSES, 'pending'] },
  }).select('item status startDate endDate');

  for (const request of requests) {
    if (!rangesOverlap(startDate, endDate, request.startDate, request.endDate)) continue;
    (request.status === 'pending' ? contested : blocked).add(String(request.item));
  }
  return { blocked, contested };
}
