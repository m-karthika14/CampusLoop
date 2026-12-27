import mongoose from 'mongoose';

import { REQUEST_MESSAGE_MAX_LENGTH, REQUEST_STATUSES } from '../constants/request.constants.js';

const borrowRequestSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    borrower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Denormalized from the item's owner at creation time: stable for the life of the
    // request, and avoids populating the item just to find out who must decide on it.
    lender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    message: { type: String, trim: true, maxlength: REQUEST_MESSAGE_MAX_LENGTH },
    status: { type: String, enum: REQUEST_STATUSES, default: 'pending' },
    // When each participant confirmed each physical step. Null until they have. Kept per
    // person (not as a single flag) so a repeated tap can be recognised and ignored.
    handoverConfirmedAt: {
      borrower: { type: Date, default: null },
      lender: { type: Date, default: null },
    },
    returnConfirmedAt: {
      borrower: { type: Date, default: null },
      lender: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

borrowRequestSchema.index({ item: 1, status: 1, startDate: 1, endDate: 1 });
borrowRequestSchema.index({ borrower: 1, createdAt: -1 });
borrowRequestSchema.index({ lender: 1, status: 1, createdAt: -1 });

// A borrower may have at most one pending request for the same item and exact date range;
// approved/rejected/cancelled history with the same dates is fine, so the index is partial.
borrowRequestSchema.index(
  { item: 1, borrower: 1, startDate: 1, endDate: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } },
);

export const BorrowRequest = mongoose.model('BorrowRequest', borrowRequestSchema);
