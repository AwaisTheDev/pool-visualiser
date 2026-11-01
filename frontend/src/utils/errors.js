export const ERROR_MESSAGES = {
  WRONG_FORMAT: 'Please upload a JPG, PNG, WebP, or HEIC photo.',
  FILE_TOO_LARGE: 'Your photo is too large. Please use an image under 10MB.',
  LOW_RESOLUTION: 'Your photo is too low quality. Please use a clearer image.',
  RATE_LIMIT: 'Our image generator is busy. Please wait a moment and try again.',
  API_5XX: 'Something went wrong on our end. Please try again.',
  FORM_SUBMIT_FAILED: "Your enquiry didn't send. Please call us or try again.",
};

export function getUserMessage(errorCode) {
  return ERROR_MESSAGES[errorCode] || 'Something went wrong. Please try again.';
}

export function formatErrorDetail(err) {
  if (!err) return null;
  const parts = [];
  if (err.body?.detail) {
    parts.push('Server: ' + err.body.detail);
    if (err.body?.stack) parts.push('\n' + err.body.stack);
  }
  parts.push(err.message || String(err));
  if (err.stack) parts.push('\n' + err.stack);
  if (err.response !== undefined) parts.push('\nResponse: ' + JSON.stringify(err.response, null, 2));
  if (err.body !== undefined) parts.push('\nBody: ' + JSON.stringify(err.body, null, 2));
  return parts.join('');
}
