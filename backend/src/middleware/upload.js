import multer from 'multer';

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif'];

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    return cb(new Error('WRONG_FORMAT'), false);
  }
  cb(null, true);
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
