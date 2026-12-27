import { ApiError } from '../utils/ApiError.js';

// Zod's wording for an absent field is written for developers; say it the way a person would.
const MISSING_FIELD = /expected .+, received undefined/;
const plainMessage = (issue) => (MISSING_FIELD.test(issue.message) ? 'This field is required' : issue.message);

function parse(schema, value) {
  const result = schema.safeParse(value ?? {});
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: plainMessage(issue) }));
    throw new ApiError(400, 'Please check the highlighted fields', { code: 'VALIDATION_ERROR', errors });
  }
  return result.data;
}

/** Replaces req.body with the parsed, allowlisted value. */
export function validateBody(schema) {
  return (req, res, next) => {
    req.body = parse(schema, req.body);
    next();
  };
}

/**
 * Sets req.validatedQuery to the parsed, allowlisted value. Express 5 makes req.query
 * a getter with no setter, so the parsed value cannot replace it directly.
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    req.validatedQuery = parse(schema, req.query);
    next();
  };
}
