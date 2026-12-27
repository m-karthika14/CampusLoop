/** "4.8" for a rating, or a plain message when there is nothing to average yet. */
export const formatRating = (rating) => (rating?.count > 0 ? rating.average.toFixed(1) : null);

export const reviewCountLabel = (count) => `${count} ${count === 1 ? 'review' : 'reviews'}`;
