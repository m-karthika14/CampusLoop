import { ApiError } from '../utils/ApiError.js';

/** Replaces req.body with the parsed, allowlisted value. */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
      throw new ApiError(400, 'Please check the highlighted fields', { code: 'VALIDATION_ERROR', errors });
    }
    req.body = result.data;
    next();
  };
}
