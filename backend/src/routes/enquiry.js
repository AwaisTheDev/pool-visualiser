import { Router } from 'express';
import { sendLeadEmail } from '../services/emailService.js';
import { logger } from '../utils/logger.js';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      postcode,
      message,
      selectedStyle,
      companyName,
      notificationEmail,
      generatedImageBase64,
    } = req.body;

    if (!fullName?.trim() || !email?.trim()) {
      return res.status(400).json({ error: 'Name and email are required' });
    }
    if (!selectedStyle) {
      return res.status(400).json({ error: 'Selected style is required' });
    }

    const to = notificationEmail || process.env.NOTIFICATION_EMAIL;
    if (!to) {
      logger.warn('No notification email configured');
      return res.status(500).json({ error: 'FORM_SUBMIT_FAILED' });
    }

    await sendLeadEmail({
      to,
      replyTo: email,
      companyName: companyName || 'Pool Visualiser',
      customerName: fullName.trim(),
      email: email.trim(),
      phone: phone?.trim(),
      postcode: postcode?.trim(),
      message: message?.trim(),
      selectedStyle,
      imageBase64: generatedImageBase64,
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true });
  } catch (err) {
    logger.error('Enquiry route error', err);
    const payload = { error: 'FORM_SUBMIT_FAILED' };
    if (process.env.NODE_ENV !== 'production') {
      payload.detail = err.message || String(err);
      if (err.stack) payload.stack = err.stack;
    }
    res.status(500).json(payload);
  }
});

export default router;
