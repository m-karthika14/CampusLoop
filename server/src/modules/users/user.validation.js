import { z } from 'zod';

import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../../constants/pagination.constants.js';

const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

/** An optional field the student may clear: an empty string or null removes it. */
const clearable = (schema) =>
  z
    .union([z.literal(''), z.null(), schema])
    .transform((value) => (value === '' ? null : value))
    .optional();

// Strict on purpose: email, password and account status must never arrive through here,
// and an unknown field is rejected rather than silently dropped.
export const updateProfileSchema = z.strictObject({
  name: z.string().trim().min(2, 'Name is too short').max(80, 'Name is too long').optional(),
  college: z.string().trim().min(2, 'College is too short').max(120, 'College is too long').optional(),
  department: clearable(z.string().trim().min(2, 'Department is too short').max(120, 'Department is too long')),
  studyYear: z
    .union([z.null(), z.int('Choose a study year').min(1, 'Choose a study year').max(6, 'Choose a study year')])
    .optional(),
  bio: clearable(z.string().trim().max(500, 'Bio must be 500 characters or fewer')),
  avatarUrl: clearable(
    z.string().trim().max(2048, 'Link is too long').refine(isHttpsUrl, 'Enter a secure (https) web address'),
  ),
});

export const directoryQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  search: z.string().trim().max(100).optional(),
  department: z.string().trim().max(120).optional(),
  studyYear: z.coerce.number().int().min(1).max(6).optional(),
});
