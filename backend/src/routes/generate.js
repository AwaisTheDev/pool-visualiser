import { Router } from 'express';
import { uploadSingle, uploadErrorHandler } from '../middleware/upload.js';
import { generateImage } from '../services/generateService.js';
import { generateLimiter } from '../middleware/rateLimit.js';
import { logger } from '../utils/logger.js';

const router = Router();

router.post(
  '/',
  generateLimiter,
  uploadSingle.fields([{ name: 'image', maxCount: 1 }]),
  uploadErrorHandler,
  async (req, res) => {
    try {
      const imageFile = req.files?.image?.[0];
      if (!imageFile?.buffer) {
        return res.status(400).json({ error: 'Image required' });
      }

      const { material, colour } = req.body;
      if (!material || !colour) {
        return res.status(400).json({ error: 'Material and colour required' });
      }

      const { buffer, retried } = await generateImage(
        imageFile.buffer,
        material,
        colour
      );

      res.set('Content-Type', 'image/png');
      res.set('X-Retried', retried ? '1' : '0');
      res.send(buffer);
    } catch (err) {
      if (err.message === 'API_5XX') {
        return res.status(502).json({ error: 'API_5XX' });
      }
      if (err.message === 'REPLICATE_API_TOKEN_MISSING') {
        return res.status(400).json({ error: 'REPLICATE_API_TOKEN_MISSING' });
      }
      logger.error('Generate route error', err);
      const payload = { error: 'Something went wrong. Please try again.' };
      if (process.env.NODE_ENV !== 'production') {
        payload.detail = err.message || String(err);
        if (err.stack) payload.stack = err.stack;
      }
      res.status(500).json(payload);
    }
  }
);

export default router;
