import sharp from 'sharp';

/**
 * Mask integrity: coverage must be between 5% and 60% of image pixels.
 */
export async function checkMaskIntegrity(maskBuffer) {
  const { data, info } = await sharp(maskBuffer)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const total = info.width * info.height;
  let whitePixels = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i] > 128) whitePixels++;
  }
  const coverage = whitePixels / total;
  if (coverage < 0.05) throw new Error('MASK_TOO_SMALL');
  if (coverage > 0.6) throw new Error('MASK_TOO_LARGE');
  return { coverage, whitePixels, total };
}
