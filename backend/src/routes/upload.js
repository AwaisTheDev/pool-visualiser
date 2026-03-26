import { Router } from 'express';
import { uploadSingle, uploadErrorHandler } from '../middleware/upload.js';
import { isHeic } from '../utils/heicConverter.js';
import { heicToPng } from '../utils/heicConverter.js';
import { validateResolution, qualityChecks } from '../utils/imagePrep.js';

const router = Router();

router.post(
  '/validate',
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
      const warnings = await qualityChecks(buffer);
      res.json({
        ok: true,
        width: meta.width,
        height: meta.height,
        warnings,
      });
    } catch (err) {
      if (err.message === 'LOW_RESOLUTION') {
        return res.status(400).json({ error: 'LOW_RESOLUTION' });
      }
      throw err;
    }
  }
);

export default router;
