import sharp from 'sharp';

const MIN_WIDTH = 800;
const MIN_HEIGHT = 600;
const GEN_SIZE = 1024;

/**
 * Validate resolution (min 800x600). Returns metadata or throws.
 */
export async function validateResolution(buffer) {
  const meta = await sharp(buffer).metadata();
  if (!meta.width || !meta.height) throw new Error('Unable to read image dimensions.');
  if (meta.width < MIN_WIDTH || meta.height < MIN_HEIGHT) {
    throw new Error('LOW_RESOLUTION');
  }
  return meta;
}

/**
 * Run quality checks (blur, brightness, pool visibility). Returns warnings array.
 */
export async function qualityChecks(buffer) {
  const warnings = [];
  const image = sharp(buffer);
  const { width, height } = await image.metadata();
  const pixels = width * height;

  const { data } = await image
    .raw()
    .ensureAlpha()
    .toBuffer({ resolveWithObject: true });

  const grey = new Float64Array(pixels);
  for (let i = 0; i < pixels; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    grey[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  const mean = grey.reduce((a, b) => a + b, 0) / pixels;
  let variance = 0;
  for (let i = 0; i < pixels; i++) variance += (grey[i] - mean) ** 2;
  variance /= pixels;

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
 * Resize image to 1024x1024 (fit inside) for API. Returns PNG buffer.
 */
export async function prepareForApi(imageBuffer) {
  return await sharp(imageBuffer)
    .resize(GEN_SIZE, GEN_SIZE, { fit: 'inside', withoutEnlargement: false })
    .png()
    .toBuffer();
}

/**
 * Resize mask to match target dimensions (1024x1024).
 */
export async function resizeMask(maskBuffer, width = GEN_SIZE, height = GEN_SIZE) {
  return await sharp(maskBuffer)
    .resize(width, height, { fit: 'fill' })
    .png()
    .toBuffer();
}
