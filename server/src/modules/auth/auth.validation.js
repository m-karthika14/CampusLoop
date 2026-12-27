import { z } from 'zod';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));

const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  // bcrypt ignores everything after 72 bytes.
  .refine((value) => Buffer.byteLength(value) <= 72, 'Use a shorter password')
  .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), 'Include at least one letter and one number');

const text = (label) =>
  z.string().trim().min(2, `${label} is too short`).max(120, `${label} is too long`);

export const registerSchema = z.strictObject({
  name: text('Name').max(80, 'Name is too long'),
  email,
  password: newPassword,
  college: text('College'),
  department: text('Department').optional(),
  studyYear: z.number().int().min(1).max(6).optional(),
});

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, 'Enter your password').max(200),
});
