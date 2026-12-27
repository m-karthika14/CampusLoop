import mongoose from 'mongoose';

import { ITEM_CATEGORIES, ITEM_CONDITIONS, ITEM_STATUSES } from '../constants/item.constants.js';

const itemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, required: true, enum: ITEM_CATEGORIES },
    condition: { type: String, required: true, enum: ITEM_CONDITIONS },
    imageUrl: { type: String, trim: true, maxlength: 2048 },
    // Informational only in the MVP; only an approved request (from Phase 5) actually blocks dates.
    availabilityNote: { type: String, required: true, trim: true, maxlength: 300 },
    lendingInstructions: { type: String, trim: true, maxlength: 300 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ITEM_STATUSES, default: 'active' },
    // Not business data: approval bumps this inside a transaction purely to force a
    // write-write conflict between two concurrent approvals on the same item, which is
    // what actually serializes them (see requests/availability.service.js).
    bookingLockTick: { type: Number, default: 0, select: false },
    // Soft delete: keeps the document (and its id) alive for any request/review history
    // referencing it, while hiding it everywhere.
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

itemSchema.index({ status: 1, category: 1 });
itemSchema.index({ title: 'text', description: 'text' });

export const Item = mongoose.model('Item', itemSchema);
