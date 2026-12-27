import { BLOCKING_REQUEST_STATUSES } from '../../constants/request.constants.js';
import { BorrowRequest } from '../../models/BorrowRequest.model.js';
import { Item } from '../../models/Item.model.js';
import { todayUTC } from '../../utils/dateRange.js';
import { countUnread, listNotifications } from '../notifications/notification.service.js';

const PARTICIPANT_POPULATE = [
  { path: 'item', select: 'title imageUrl' },
  { path: 'borrower', select: 'name' },
  { path: 'lender', select: 'name' },
];

// Handover and return confirmations arrive with the transaction workflow; the statuses
// already exist, so these counts become non-zero on their own when that ships.
const ACTION_STATUSES = ['handover_pending', 'return_pending'];

/**
 * Everything on the dashboard, for one student. Every query is scoped to `userId` in the
 * filter itself, so there is no code path that could count or list someone else's data.
 */
export async function buildDashboardSummary(userId) {
  const mine = { $or: [{ borrower: userId }, { lender: userId }] };

  const [itemCounts, requestCounts, incoming, upcoming, unreadNotifications, recent] = await Promise.all([
    Item.aggregate([
      { $match: { owner: userId, deletedAt: null } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    BorrowRequest.aggregate([
      { $match: mine },
      {
        $group: {
          _id: { role: { $cond: [{ $eq: ['$borrower', userId] }, 'borrower', 'lender'] }, status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]),
    BorrowRequest.find({ lender: userId, status: 'pending' }).sort({ createdAt: 1 }).limit(3).populate(PARTICIPANT_POPULATE),
    BorrowRequest.find({ ...mine, status: { $in: BLOCKING_REQUEST_STATUSES }, endDate: { $gt: todayUTC() } })
      .sort({ startDate: 1, _id: 1 })
      .limit(4)
      .populate(PARTICIPANT_POPULATE),
    countUnread(userId),
    listNotifications(userId, { page: 1, limit: 4 }),
  ]);

  const items = Object.fromEntries(itemCounts.map((row) => [row._id, row.count]));
  const count = (role, statuses) =>
    requestCounts
      .filter((row) => (!role || row._id.role === role) && statuses.includes(row._id.status))
      .reduce((sum, row) => sum + row.count, 0);

  return {
    summary: {
      listings: { active: items.active ?? 0, inactive: items.inactive ?? 0 },
      requests: {
        incomingPending: count('lender', ['pending']),
        outgoingPending: count('borrower', ['pending']),
        borrowing: count('borrower', BLOCKING_REQUEST_STATUSES),
        lending: count('lender', BLOCKING_REQUEST_STATUSES),
        pendingActions: count(null, ACTION_STATUSES),
        completed: count(null, ['completed']),
      },
      unreadNotifications,
    },
    incoming,
    upcoming,
    recent: recent.notifications,
  };
}
