import rateLimit from 'express-rate-limit';

const isStaging = (process.env.APP_ENV || '').toLowerCase() === 'staging';
const passthroughLimiter = (_req, _res, next) => next();

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests. Please try again later.' },
});

export const generateLimiter = isStaging
  ? passthroughLimiter
  : rateLimit({
      windowMs: 60 * 1000,
      max: 10,
      message: { error: 'Our image generator is busy. Please wait a moment and try again.' },
    });
