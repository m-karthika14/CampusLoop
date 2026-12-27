import { BLOCKING_REQUEST_STATUSES } from '../../constants/request.constants.js';
import { BorrowRequest } from '../../models/BorrowRequest.model.js';
import { Item } from '../../models/Item.model.js';
import { todayUTC } from '../../utils/dateRange.js';
import { nextActionFor, OWED_ACTIONS, roleOf } from '../requests/request.state-machine.js';
import { countUnread, listNotifications } from '../notifications/notification.service.js';

const PARTICIPANT_POPULATE = [
  { path: 'item', select: 'title imageUrl' },
  { path: 'borrower', select: 'name' },
  { path: 'lender', select: 'name' },
];

// Steps where somebody may still owe a confirmation. Whether it is *this* student's turn
// depends on who has confirmed, so it is decided per request below.
const CONFIRMATION_STATUSES = ['approved', 'handover_pending', 'return_pending'];

/**
 * Everything on the dashboard, for one student. Every query is scoped to `userId` in the
 * filter itself, so there is no code path that could count or list someone else's data.
 */
export async function buildDashboardSummary(userId) {
  const mine = { $or: [{ borrower: userId }, { lender: userId }] };

  const [itemCounts, requestCounts, incoming, upcoming, confirmable, unreadNotifications, recent] = await Promise.all([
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
    BorrowRequest.find({ ...mine, status: { $in: CONFIRMATION_STATUSES } }).sort({ updatedAt: 1, _id: 1 }).populate(PARTICIPANT_POPULATE),
    countUnread(userId),
    listNotifications(userId, { page: 1, limit: 4 }),
  ]);

  // What this student still has to confirm: a handover they have not confirmed, or a return
  // they have been asked to confirm.
  const owed = confirmable.filter((request) => OWED_ACTIONS.includes(nextActionFor(request, roleOf(request, userId))));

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
        pendingActions: owed.length,
        completed: count(null, ['completed']),
      },
      unreadNotifications,
    },
    incoming,
    actions: owed.slice(0, 3),
    upcoming,
    recent: recent.notifications,
  };
}
