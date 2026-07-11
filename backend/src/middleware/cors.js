import cors from 'cors';
import { env } from '../config/env.js';

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (env.frontendOrigins.includes(origin)) return true;
  if (env.allowVercelPreviews) {
    try {
      return new URL(origin).hostname.endsWith('.vercel.app');
    } catch {
      return false;
    }
  }
  return false;
}

export const corsMiddleware = cors({
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
});
