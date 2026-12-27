import mongoose from 'mongoose';

import { Review } from '../../models/Review.model.js';
import { BorrowRequest } from '../../models/BorrowRequest.model.js';
import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { paginationMeta } from '../../utils/pagination.js';
import { inTransaction } from '../../utils/transaction.js';
import { notifyReviewReceived } from '../notifications/notification.service.js';
import { roleOf } from '../requests/request.state-machine.js';

const DUPLICATE_KEY = 11000;
const round1 = (value) => Math.round(value * 10) / 10;

const REVIEW_POPULATE = [
  { path: 'reviewer', select: 'name' },
  { path: 'reviewee', select: 'name' },
  { path: 'transaction', select: 'item', populate: { path: 'item', select: 'title' } },
];

/**
 * Average rating and count per student, always worked out from the reviews that exist.
 * Nothing stores a running average, so it cannot drift or be set by a client.
 */
export async function getRatingSummaries(userIds) {
  const summaries = new Map();
  if (userIds.length === 0) return summaries;

  const rows = await Review.aggregate([
    { $match: { reviewee: { $in: userIds.map((id) => new mongoose.Types.ObjectId(String(id))) } } },
    { $group: { _id: '$reviewee', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  for (const row of rows) summaries.set(String(row._id), { average: round1(row.average), count: row.count });
  return summaries;
}

export const NO_RATING = { average: null, count: 0 };

export async function createReview(reviewerId, { transactionId, rating, comment }) {
  const notFound = () => new ApiError(404, 'Transaction not found', { code: 'NOT_FOUND' });
  if (!mongoose.isValidObjectId(transactionId)) throw notFound();

  try {
    return await inTransaction(async (session) => {
      const transaction = await BorrowRequest.findById(transactionId).session(session);
      const role = transaction && roleOf(transaction, reviewerId);
      // Not a participant: indistinguishable from "does not exist", like every other request route.
      if (!role) throw notFound();
      if (transaction.status !== 'completed') {
        throw new ApiError(409, 'You can review once the loan is complete', { code: 'INVALID_STATE' });
      }

      // The reviewee is whoever the reviewer was dealing with, never something they name.
      const reviewee = role === 'borrower' ? transaction.lender : transaction.borrower;
      const [review] = await Review.create(
        [{ transaction: transaction._id, reviewer: reviewerId, reviewee, rating, comment }],
        { session },
      );

      const reviewer = await User.findById(reviewerId).select('name').session(session);
      await notifyReviewReceived(review, reviewer.name, { session });
      return review._id;
    }).then((id) => Review.findById(id).populate(REVIEW_POPULATE));
  } catch (error) {
    if (error.code === DUPLICATE_KEY) {
      throw new ApiError(409, 'You have already reviewed this loan', { code: 'DUPLICATE_RESOURCE' });
    }
    throw error;
  }
}

export async function listReviewsFor(studentId, { page, limit }) {
  const filter = { reviewee: studentId };
  const [reviews, total, summaries] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(REVIEW_POPULATE),
    Review.countDocuments(filter),
    getRatingSummaries([studentId]),
  ]);
  return { reviews, rating: summaries.get(String(studentId)) ?? NO_RATING, meta: paginationMeta({ page, limit, total }) };
}

/** Both participants' reviews of one transaction, for its details page. */
export const listReviewsForTransaction = (transactionId) =>
  Review.find({ transaction: transactionId }).sort({ createdAt: 1 }).populate(REVIEW_POPULATE);
