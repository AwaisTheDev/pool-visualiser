import multer from 'multer';
import path from 'path';

const MAX_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif']);

function hasAllowedExtension(filename = '') {
  return ALLOWED_EXT.has(path.extname(filename).toLowerCase());
}

const fileFilter = (_req, file, cb) => {
  const mime = (file.mimetype || '').toLowerCase();
  const name = file.originalname || '';

  // Mobile browsers often send an empty MIME type or octet-stream for camera-roll photos.
  if (ALLOWED_TYPES.has(mime)) {
    return cb(null, true);
  }
  if ((!mime || mime === 'application/octet-stream') && hasAllowedExtension(name)) {
    return cb(null, true);
  }
  if (hasAllowedExtension(name)) {
    return cb(null, true);
  }
  return cb(new Error('WRONG_FORMAT'), false);
};

export const uploadSingle = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter,
});

export function uploadErrorHandler(err, _req, res, next) {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'FILE_TOO_LARGE' });
  }
  if (err.message === 'WRONG_FORMAT') {
    return res.status(400).json({ error: 'WRONG_FORMAT' });
  }
  if (err.message === 'NO_IMAGE') {
    return res.status(400).json({ error: 'No image provided' });
  }
  if (err.message === 'LOW_RESOLUTION') {
    return res.status(400).json({ error: 'LOW_RESOLUTION' });
  }
  next(err);
}
