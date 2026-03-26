export const ERROR_MESSAGES = {
  WRONG_FORMAT: 'Please upload a JPG or PNG photo.',
  FILE_TOO_LARGE: 'Your photo is too large. Please use an image under 10MB.',
  LOW_RESOLUTION: 'Your photo is too low quality. Please use a clearer image.',
  BLUR: 'Your photo looks a bit blurry — results may not be accurate. Continue anyway or upload a clearer photo.',
  DARK: 'Your photo lighting may affect results. Continue anyway or try a better-lit photo.',
  BRIGHT: 'Your photo lighting may affect results. Continue anyway or try a better-lit photo.',
  MASK_TOO_SMALL: "Your selection looks a bit small — try clicking a few more points on the deck area.",
  MASK_TOO_LARGE: "It looks like too much is selected. Try being more precise around the deck.",
  RATE_LIMIT: 'Our image generator is busy. Please wait a moment and try again.',
  API_5XX: 'Something went wrong on our end. Please try again.',
  FORM_SUBMIT_FAILED: "Your enquiry didn't send. Please call us or try again.",
};

export function getUserMessage(errorCode) {
  return ERROR_MESSAGES[errorCode] || 'Something went wrong. Please try again.';
}
