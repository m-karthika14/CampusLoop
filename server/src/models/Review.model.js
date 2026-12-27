import mongoose from 'mongoose';

import { REVIEW_COMMENT_MAX_LENGTH } from '../constants/review.constants.js';

const reviewSchema = new mongoose.Schema(
  {
    // The completed borrow request this review is about.
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'BorrowRequest', required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    comment: { type: String, trim: true, maxlength: REVIEW_COMMENT_MAX_LENGTH },
  },
  { timestamps: true },
);

// One review per person per transaction, enforced by the database and not only by the API.
reviewSchema.index({ transaction: 1, reviewer: 1 }, { unique: true });
reviewSchema.index({ reviewee: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);
