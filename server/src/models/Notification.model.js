import mongoose from 'mongoose';

import { NOTIFICATION_RESOURCE_TYPES, NOTIFICATION_TYPES } from '../constants/notification.constants.js';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    // Short, safe text: names and item titles only, never contact details or message bodies.
    message: { type: String, required: true, trim: true, maxlength: 240 },
    resourceType: { type: String, enum: NOTIFICATION_RESOURCE_TYPES },
    resourceId: { type: mongoose.Schema.Types.ObjectId },
    readAt: { type: Date, default: null },
    // One event reaches one recipient once: a retried workflow cannot notify twice.
    dedupeKey: { type: String, maxlength: 120 },
  },
  { timestamps: true },
);

notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } });

export const Notification = mongoose.model('Notification', notificationSchema);
