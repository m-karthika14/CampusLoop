import { z } from 'zod';

import { ITEM_CATEGORIES, ITEM_CONDITIONS, ITEM_STATUSES } from '../../constants/item.constants.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../../constants/pagination.constants.js';
import { parseDateOnly } from '../../utils/dateRange.js';

const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

const itemFields = {
  title: z.string().trim().min(3, 'Title is too short').max(120, 'Title is too long'),
  description: z.string().trim().min(10, 'Description is too short').max(2000, 'Description is too long'),
  category: z.enum(ITEM_CATEGORIES, { message: 'Choose a category' }),
  condition: z.enum(ITEM_CONDITIONS, { message: 'Choose a condition' }),
  imageUrl: z
    .string()
    .trim()
    .max(2048, 'Link is too long')
    .refine(isHttpsUrl, 'Enter a secure (https) web address')
    .optional(),
  availabilityNote: z.string().trim().min(5, 'Add a short availability note').max(300, 'Note is too long'),
  lendingInstructions: z.string().trim().max(300, 'Lending instructions are too long').optional(),
};

export const createItemSchema = z.strictObject(itemFields);
export const updateItemSchema = z.strictObject(itemFields);

export const statusSchema = z.strictObject({
  status: z.enum(ITEM_STATUSES, { message: 'Status must be active or inactive' }),
});

// Unknown category/condition/sort values are rejected, not silently ignored: never pass
// an un-allowlisted value through to a Mongo query.
const dateOnly = z
  .string()
  .trim()
  .refine((value) => parseDateOnly(value) !== null, 'Use the format YYYY-MM-DD');

export const exploreQuerySchema = z
  .strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  search: z.string().trim().max(100).optional(),
  category: z.enum(ITEM_CATEGORIES).optional(),
  condition: z.enum(ITEM_CONDITIONS).optional(),
  sort: z.enum(['newest', 'title']).optional(),
  // Optional "free for these dates" filter: both dates or neither.
  startDate: dateOnly.optional(),
  endDate: dateOnly.optional(),
  })
  .refine((query) => Boolean(query.startDate) === Boolean(query.endDate), {
    message: 'Choose both a start and an end date',
    path: ['endDate'],
  });
