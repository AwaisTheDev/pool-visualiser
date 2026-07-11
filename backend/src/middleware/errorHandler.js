import { logger } from '../utils/logger.js';
import { isProduction } from '../config/env.js';

const STATUS_BY_CODE = {
  LOW_RESOLUTION: 400,
  WRONG_FORMAT: 400,
  FILE_TOO_LARGE: 400,
  REPLICATE_API_TOKEN_MISSING: 400,
  API_5XX: 502,
  RATE_LIMIT: 429,
  FORM_SUBMIT_FAILED: 500,
};

export function errorHandler(err, _req, res, _next) {
  const code = err.message;
  const status = STATUS_BY_CODE[code] || err.status || 500;

  if (status >= 500) {
    logger.error(err);
  }

  if (STATUS_BY_CODE[code]) {
    return res.status(status).json({ error: code });
  }

  const payload = { error: 'Something went wrong on our end. Please try again.' };
  if (!isProduction) {
    payload.detail = err.message || String(err);
    if (err.stack) payload.stack = err.stack;
  }
  res.status(status).json(payload);
}

export function devErrorPayload(err) {
  const payload = { error: 'Something went wrong. Please try again.' };
  if (!isProduction) {
    payload.detail = err.message || String(err);
    if (err.stack) payload.stack = err.stack;
  }
  return payload;
}
