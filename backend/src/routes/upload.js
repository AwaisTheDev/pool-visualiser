import { Router } from 'express';
import { uploadSingle, uploadErrorHandler } from '../middleware/upload.js';
import { validateUpload } from '../services/imageService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post(
  '/validate',
  uploadSingle.single('image'),
  uploadErrorHandler,
  asyncHandler(async (req, res) => {
    if (!req.file?.buffer) {
      return res.status(400).json({ error: 'No image provided' });
    }
    const { width, height, warnings, previewBase64 } = await validateUpload(req.file.buffer);
    res.json({ ok: true, width, height, warnings, previewBase64 });
  })
);

export default router;
