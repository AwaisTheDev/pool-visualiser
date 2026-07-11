import { Router } from 'express';
import { sendLeadEmail } from '../services/emailService.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { devErrorPayload } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';

const router = Router();

router.post(
  '/',
  asyncHandler(async (req, res) => {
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

    const to = notificationEmail || env.notificationEmail;
    if (!to) {
      logger.warn('No notification email configured');
      return res.status(500).json({ error: 'FORM_SUBMIT_FAILED' });
    }

    try {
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
      res.status(500).json(devErrorPayload(err));
    }
  })
);

export default router;
