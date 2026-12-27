/** A review as anyone signed in may see it: who wrote it, the stars, the words, the date. */
export function toReview(review) {
  return {
    id: String(review._id),
    transactionId: String(review.transaction?._id ?? review.transaction),
    rating: review.rating,
    comment: review.comment ?? null,
    createdAt: review.createdAt,
    reviewer: { id: String(review.reviewer._id ?? review.reviewer), name: review.reviewer.name },
    reviewee: { id: String(review.reviewee._id ?? review.reviewee), name: review.reviewee.name },
    item: review.transaction?.item?.title ? { id: String(review.transaction.item._id), title: review.transaction.item.title } : null,
  };
}
