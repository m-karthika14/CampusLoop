import { z } from 'zod';

import { REQUEST_MESSAGE_MAX_LENGTH } from '../../constants/request.constants.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../../constants/pagination.constants.js';
import { parseDateOnly } from '../../utils/dateRange.js';

const dateOnly = z
  .string()
  .trim()
  .refine((value) => parseDateOnly(value) !== null, 'Use the format YYYY-MM-DD');

export const createRequestSchema = z.strictObject({
  itemId: z.string().trim().min(1, 'Choose an item'),
  startDate: dateOnly,
  endDate: dateOnly,
  message: z.string().trim().max(REQUEST_MESSAGE_MAX_LENGTH, 'Message is too long').optional(),
});

// Only these two are ever a lender's decision; every other status change goes through its
// own endpoint (cancel, handover, return) and never through a client-supplied status.
export const decisionSchema = z.strictObject({
  decision: z.enum(['approved', 'rejected'], { message: 'Decision must be approved or rejected' }),
});

export const requestListQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
});
