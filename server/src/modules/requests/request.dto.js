import { toReview } from '../reviews/review.dto.js';
import { nextActionFor, roleOf } from './request.state-machine.js';

function personSummary(user) {
  return { id: String(user._id ?? user), name: user.name };
}

function itemSummary(item) {
  return {
    id: String(item._id ?? item),
    title: item.title,
    imageUrl: item.imageUrl ?? null,
    category: item.category ?? null,
  };
}

const confirmations = (pair) => ({
  borrowerConfirmedAt: pair?.borrower ?? null,
  lenderConfirmedAt: pair?.lender ?? null,
});

/**
 * For both the borrower and the lender: the request is private to its two participants.
 * Given who is looking, it also says which side they are and what they can do next, so
 * the page shows exactly the buttons the server would accept.
 */
export function toRequestSummary(request, viewerId = null) {
  const role = viewerId ? roleOf(request, viewerId) : null;

  return {
    id: String(request._id),
    item: itemSummary(request.item),
    borrower: personSummary(request.borrower),
    lender: personSummary(request.lender),
    startDate: request.startDate.toISOString().slice(0, 10),
    endDate: request.endDate.toISOString().slice(0, 10),
    message: request.message ?? null,
    status: request.status,
    handover: confirmations(request.handoverConfirmedAt),
    return: confirmations(request.returnConfirmedAt),
    viewerRole: role,
    nextAction: nextActionFor(request, role),
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  };
}

/** The transaction details page: the summary plus both participants' reviews of it. */
export function toRequestDetail(request, viewerId, reviews) {
  const reviewedByViewer = reviews.some((review) => String(review.reviewer._id) === String(viewerId));

  return {
    ...toRequestSummary(request, viewerId),
    reviews: reviews.map(toReview),
    canReview: request.status === 'completed' && !reviewedByViewer,
  };
}
