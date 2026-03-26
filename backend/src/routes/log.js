import { Router } from 'express';
import { fileLogger } from '../utils/fileLogger.js';

const router = Router();

router.post('/', (req, res) => {
  if (!fileLogger.isEnabled()) {
    return res.status(204).end();
  }
  const { level = 'info', message, detail } = req.body;
  const allowed = ['debug', 'info', 'warn', 'error'];
  const l = allowed.includes(level) ? level : 'info';
  const payload = detail != null ? [message, detail] : [message];
  try {
    fileLogger[l](...payload);
  } catch (_) {}
  res.status(204).end();
});

export default router;
