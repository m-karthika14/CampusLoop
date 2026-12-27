import { z } from 'zod';

import { ITEM_CATEGORIES } from '../../constants/item.constants.js';
import { parseDateOnly } from '../../utils/dateRange.js';

const dateOnly = z
  .string()
  .trim()
  .refine((value) => parseDateOnly(value) !== null, 'Use the format YYYY-MM-DD');

export const matchSearchSchema = z.strictObject({
  query: z.string().trim().min(2, 'Tell us what you need').max(200, 'Please keep it under 200 characters'),
  startDate: dateOnly,
  endDate: dateOnly,
  category: z.enum(ITEM_CATEGORIES, { message: 'Choose a listed category' }).optional(),
});
