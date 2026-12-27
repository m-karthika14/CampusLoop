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

    const parserMessage = BODY_PARSER_MESSAGES[error.type];
    if (parserMessage) {
      return res.status(error.status).json({ success: false, message: parserMessage, errors: [] });
    }

    logger.error({ err: error, requestId: req.id }, 'Unexpected error');
    return res.status(500).json({ success: false, message: 'Something went wrong', errors: [] });
  };
}
