import sgMail from '@sendgrid/mail';
import { logger } from '../utils/logger.js';

export async function sendLeadEmail({
  to,
  replyTo,
  companyName,
  customerName,
  email,
  phone,
  postcode,
  message,
  selectedStyle,
  imageBase64,
  timestamp,
}) {
  if (!process.env.SENDGRID_API_KEY) {
    logger.warn('SENDGRID_API_KEY not set; skipping email');
    return;
  }
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);

  const html = `
    <h2>New Pool Renovation Enquiry</h2>
    <p><strong>Company:</strong> ${companyName}</p>
    <p><strong>Name:</strong> ${customerName}</p>
    <p><strong>Email:</strong> ${email}</p>
    <p><strong>Phone:</strong> ${phone || '—'}</p>
    <p><strong>Postcode:</strong> ${postcode || '—'}</p>
    <p><strong>Selected style:</strong> ${selectedStyle}</p>
    <p><strong>Submitted:</strong> ${timestamp}</p>
    ${message ? `<p><strong>Message:</strong><br/>${message}</p>` : ''}
    ${imageBase64 ? `<p><strong>Generated preview:</strong><br/><img src="data:image/png;base64,${imageBase64}" alt="Preview" style="max-width:400px;height:auto;"/></p>` : ''}
  `;

  const msg = {
    to: to || process.env.NOTIFICATION_EMAIL,
    from: process.env.SENDGRID_FROM || 'noreply@poolvisualiser.com',
    replyTo: replyTo || email,
    subject: `Pool renovation enquiry from ${customerName}`,
    html,
  };

  await sgMail.send(msg);
}
