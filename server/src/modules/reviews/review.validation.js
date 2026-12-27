import { z } from 'zod';

import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../../constants/pagination.constants.js';
import { REVIEW_COMMENT_MAX_LENGTH } from '../../constants/review.constants.js';

// Strict: the reviewer comes from the session and the reviewee from the transaction, so a
// body that tries to name either is refused, not quietly ignored.
export const createReviewSchema = z.strictObject({
  transactionId: z.string().trim().min(1, 'Choose a transaction'),
  rating: z.number({ message: 'Choose a rating from 1 to 5' }).int('Choose a rating from 1 to 5').min(1, 'Choose a rating from 1 to 5').max(5, 'Choose a rating from 1 to 5'),
  comment: z
    .string()
    .trim()
    .max(REVIEW_COMMENT_MAX_LENGTH, `Keep your comment under ${REVIEW_COMMENT_MAX_LENGTH} characters`)
    .transform((value) => value || undefined)
    .optional(),
});

export const reviewListQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
});
