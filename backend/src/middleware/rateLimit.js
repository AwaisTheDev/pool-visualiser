import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const passthrough = (_req, _res, next) => next();

export const generateLimiter =
  env.appEnv === 'staging'
    ? passthrough
    : rateLimit({
        windowMs: 60 * 1000,
        max: 10,
        message: { error: 'RATE_LIMIT' },
      });
