import sharp from 'sharp';

const MIN_WIDTH = 800;
const MIN_HEIGHT = 600;
const GEN_SIZE = 1024;
const QUALITY_CHECK_SIZE = 800;
const PREVIEW_SIZE = 1280;

/**
 * Auto-orient via EXIF then return usable sharp instance + metadata.
 * Critical for phone photos that store rotation in EXIF only.
 */
async function orientedImage(buffer) {
  const image = sharp(buffer).rotate();
  const meta = await image.metadata();
  return { image, meta };
}

/**
 * Validate resolution (min 800x600). Returns metadata or throws.
 */
export async function validateResolution(buffer) {
  const { meta } = await orientedImage(buffer);
  if (!meta.width || !meta.height) throw new Error('Unable to read image dimensions.');
  if (meta.width < MIN_WIDTH || meta.height < MIN_HEIGHT) {
    throw new Error('LOW_RESOLUTION');
  }
  return meta;
}

/**
 * Run quality checks (blur, brightness). Returns warnings array.
 * Downscales first so large phone photos stay fast and memory-safe.
 */
export async function qualityChecks(buffer) {
  const warnings = [];
  const image = sharp(buffer)
    .rotate()
    .resize(QUALITY_CHECK_SIZE, QUALITY_CHECK_SIZE, { fit: 'inside', withoutEnlargement: true });

  const { data, info } = await image
    .raw()
    .ensureAlpha()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const pixels = width * height;

  const grey = new Float64Array(pixels);
  for (let i = 0; i < pixels; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    grey[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  const mean = grey.reduce((a, b) => a + b, 0) / pixels;
  const laplacianVariance = approximateLaplacianVariance(grey, width, height);
  if (laplacianVariance < 100) warnings.push('BLUR');
  if (mean < 40) warnings.push('DARK');
  if (mean > 220) warnings.push('BRIGHT');

  return warnings;
}

function approximateLaplacianVariance(grey, width, height) {
  let sum = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - width] - grey[i + width];
      sum += lap * lap;
      count++;
    }
  }
  return count > 0 ? sum / count : 0;
}

/**
 * Build a browser-safe JPEG preview (handles HEIC + EXIF orientation).
 */
export async function preparePreview(buffer) {
  return sharp(buffer)
    .rotate()
    .resize(PREVIEW_SIZE, PREVIEW_SIZE, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
}

/**
 * Resize image to 1024x1024 (fit inside) for API. Returns PNG buffer.
 */
export async function prepareForApi(imageBuffer) {
  return sharp(imageBuffer)
    .rotate()
    .resize(GEN_SIZE, GEN_SIZE, { fit: 'inside', withoutEnlargement: false })
    .png()
    .toBuffer();
}
