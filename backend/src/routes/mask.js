import { Router } from 'express';
import { uploadSingle, uploadErrorHandler } from '../middleware/upload.js';
import { isHeic } from '../utils/heicConverter.js';
import { heicToPng } from '../utils/heicConverter.js';
import { validateResolution, qualityChecks } from '../utils/imagePrep.js';
import { checkMaskIntegrity } from '../services/validationService.js';
import { getMaskFromPoints, refineUserMask, getMaskAuto } from '../services/maskService.js';
import { logger } from '../utils/logger.js';

const router = Router();

router.post(
  '/',
  uploadSingle.single('image'),
  uploadErrorHandler,
  async (req, res) => {
    try {
      let buffer = req.file?.buffer;
      if (!buffer) {
        return res.status(400).json({ error: 'No image provided' });
      }
      if (isHeic(buffer)) {
        buffer = await heicToPng(buffer);
      }
      const meta = await validateResolution(buffer);
      await qualityChecks(buffer);

      const selectionType = req.body.selectionType;
      const pointsRaw = req.body.points;
      const maskImage = req.body.maskImage;
      let maskBuffer;

      const points = typeof pointsRaw === 'string' ? JSON.parse(pointsRaw || '[]') : pointsRaw || [];
      if (selectionType === 'auto') {
        logger.debug('Mask auto-detect started', { width: meta.width, height: meta.height });
        maskBuffer = await getMaskAuto(buffer);
        logger.debug('Mask auto-detect completed');
      } else if (selectionType === 'points' && Array.isArray(points) && points.length >= 1 && points.length <= 5) {
        const imageWidth = meta.width;
        const imageHeight = meta.height;
        maskBuffer = await getMaskFromPoints(buffer, points, imageWidth, imageHeight);
      } else if (selectionType === 'mask' && maskImage) {
        const maskBuf = Buffer.from(maskImage, 'base64');
        maskBuffer = await refineUserMask(maskBuf);
      } else {
        return res.status(400).json({ error: 'Invalid selection data' });
      }

      await checkMaskIntegrity(maskBuffer);

      res.set('Content-Type', 'image/png');
      res.send(maskBuffer);
    } catch (err) {
      if (err.message === 'MASK_TOO_SMALL') {
        return res.status(400).json({ error: 'MASK_TOO_SMALL' });
      }
      if (err.message === 'MASK_TOO_LARGE') {
        return res.status(400).json({ error: 'MASK_TOO_LARGE' });
      }
      if (err.message === 'RATE_LIMIT') {
        return res.status(429).json({ error: 'RATE_LIMIT' });
      }
      if (err.message === 'API_5XX') {
        return res.status(502).json({ error: 'API_5XX' });
      }
      logger.error('Mask route error', err);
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
