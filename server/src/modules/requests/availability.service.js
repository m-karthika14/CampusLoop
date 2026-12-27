import { BLOCKING_REQUEST_STATUSES } from '../../constants/request.constants.js';
import { BorrowRequest } from '../../models/BorrowRequest.model.js';
import { rangesOverlap } from '../../utils/dateRange.js';

/**
 * Shared by request approval and Smart Match (Phase 7): true if any request in a blocking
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

export async function itemHasBlockingBooking(itemId) {
  return hasBlockingConflict({ item: itemId, startDate: new Date(0), endDate: new Date('9999-12-31') });
}
