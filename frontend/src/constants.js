export const STEPS = [
  { id: 1, label: 'Upload' },
  { id: 2, label: 'Style & Generate' },
  { id: 3, label: 'Result' },
];

export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
];

// Include extensions so iOS/Android pickers surface HEIC/WebP reliably.
export const ACCEPTED_IMAGE_INPUT = [
  ...ACCEPTED_IMAGE_TYPES,
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.heic',
  '.heif',
].join(',');

export const ACCEPTED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const PHOTO_ASPECT_RATIO = 10 / 8;

export const WARNING_MESSAGES = {
  BLUR: 'Your photo looks a little blurry, so the preview may be less accurate.',
  DARK: 'The photo is quite dark, which can affect preview quality.',
  BRIGHT: 'The photo is very bright, which can affect preview quality.',
};

export const GENERATION_LOADING_MESSAGES = [
  'AI is doing its magic…',
  'Renovating your pool deck—stone by stone…',
  'Matching colours, textures, and lighting…',
  'Keeping everything else exactly the same…',
  'Adding realistic shadows and reflections…',
  'Final touches—almost ready…',
];
