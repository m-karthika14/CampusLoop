import { ApiError } from '../utils/ApiError.js';

const BODY_PARSER_MESSAGES = {
  'entity.parse.failed': 'Request body is not valid JSON',
  'entity.too.large': 'Request body is too large',
};

export function errorHandler(logger) {
  // Express recognises error middleware by its four arguments.
  return (error, req, res, _next) => {
    if (error instanceof ApiError) {
      return res.status(error.status).json({ success: false, message: error.message, errors: error.errors });
    }

    // Body-parser errors carry a type and a 4xx status: the client's fault, not ours.
    if (error.type && error.status >= 400 && error.status < 500) {
      const message = BODY_PARSER_MESSAGES[error.type] ?? 'The request could not be read';
      return res.status(error.status).json({ success: false, message, errors: [] });
    }

    logger.error({ err: error, requestId: req.id }, 'Unexpected error');
    return res.status(500).json({ success: false, message: 'Something went wrong', errors: [] });
  };
}
