import Replicate from 'replicate';
import sharp from 'sharp';
import { prepareForApi, resizeMask } from '../utils/imagePrep.js';
import { logger } from '../utils/logger.js';

const SAM_MODEL = 'meta/sam-2:fe97b453a6455861e3bac769b441ca1f1086110da7466dbb65cf1eecfd60dc83';
const FEATHER_SIGMA = 3;
const MASK_SIZE = 1024;
// Expand the base (pool-ish) mask outward to form a deck "ring".
// Larger blur => thicker ring. Lower threshold => more expansion.
const DECK_EXPAND_BLUR_SIGMA = 18;
const DECK_EXPAND_THRESHOLD = 10;

/**
 * Run SAM 2 with point prompts. Points: [{ x, y, positive: boolean }].
 * Image buffer is resized to 1024 for API, coordinates must be in 0-1 or same dimensions as sent.
 */
export async function getMaskFromPoints(imageBuffer, points, imageWidth, imageHeight) {
  if (!process.env.REPLICATE_API_TOKEN) {
    throw new Error('REPLICATE_API_TOKEN_MISSING');
  }
  const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });
  const resized = await prepareForApi(imageBuffer);
  const meta = await sharp(resized).metadata();
  const w = meta.width;
  const h = meta.height;

  const scaleX = w / imageWidth;
  const scaleY = h / imageHeight;
  const coords = points.map((p) => `[${Math.round(p.x * scaleX)},${Math.round(p.y * scaleY)}]`).join(',');
  const labels = points.map((p) => (p.positive ? '1' : '0')).join(',');

  const dataUri = `data:image/png;base64,${resized.toString('base64')}`;

  const input = {
    image: dataUri,
    point_coords: coords,
    point_labels: labels,
  };

  let output;
  try {
    output = await replicate.run(SAM_MODEL, { input });
  } catch (err) {
    logger.error('Replicate SAM 2 error', err);
    if (err.status === 429) throw new Error('RATE_LIMIT');
    if (err.status >= 500) throw new Error('API_5XX');
    throw err;
  }

  if (!output?.combined_mask) {
    throw new Error('SAM returned no mask');
  }

  const maskUrl = typeof output.combined_mask === 'string' ? output.combined_mask : output.combined_mask.url;
  const res = await fetch(maskUrl);
  const maskBuffer = Buffer.from(await res.arrayBuffer());
  return refineMask(maskBuffer);
}

/**
 * Refine mask: normalize to grayscale, threshold, then feather edges with blur.
 * (Dilation skipped — Sharp .morphology not available in all builds.)
 */
export async function refineMask(maskBuffer) {
  const normalized = await sharp(maskBuffer)
    .grayscale()
    .threshold(128)
    .toBuffer();

  const feathered = await sharp(normalized)
    .blur(FEATHER_SIGMA)
    .toBuffer();

  return feathered;
}

/**
 * When frontend sends a rasterized mask (lasso polygon), just refine it.
 */
export async function refineUserMask(maskBuffer) {
  const resized = await sharp(maskBuffer)
    .resize(MASK_SIZE, MASK_SIZE, { fit: 'fill' })
    .grayscale()
    .threshold(128)
    .toBuffer();
  return refineMask(resized);
}

async function toBinaryRaw(maskBuffer) {
  const resized = await sharp(maskBuffer)
    .resize(MASK_SIZE, MASK_SIZE, { fit: 'fill' })
    .grayscale()
    .threshold(128)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return resized;
}

async function deriveDeckRingMask(maskBuffer) {
  // Base binary mask (pool-ish)
  const { data: baseRaw, info } = await toBinaryRaw(maskBuffer);
  const width = info.width;
  const height = info.height;

  // Expand outward (approx dilation) via blur + low threshold
  const expandedRaw = await sharp(baseRaw, { raw: { width, height, channels: 1 } })
    .png()
    .blur(DECK_EXPAND_BLUR_SIGMA)
    .threshold(DECK_EXPAND_THRESHOLD)
    .raw()
    .toBuffer();

  // Ring = expanded \ base
  const ringRaw = Buffer.alloc(expandedRaw.length);
  for (let i = 0; i < expandedRaw.length; i++) {
    const isExpanded = expandedRaw[i] > 128;
    const isBase = baseRaw[i] > 128;
    ringRaw[i] = isExpanded && !isBase ? 255 : 0;
  }

  const ringPng = await sharp(ringRaw, { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();

  // Feather edges for smoother generations
  return refineMask(ringPng);
}

/**
 * Auto-detect pool: run SAM 2 with image only (automatic segmentation).
 * Returns a derived deck/surround ring mask (expanded minus base).
 * Falls back to the base mask if derivation fails.
 */
export async function getMaskAuto(imageBuffer) {
  if (!process.env.REPLICATE_API_TOKEN) {
    throw new Error('REPLICATE_API_TOKEN_MISSING');
  }
  const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });
  const resized = await prepareForApi(imageBuffer);
  const dataUri = `data:image/png;base64,${resized.toString('base64')}`;

  const input = { image: dataUri };

  let output;
  try {
    output = await replicate.run(SAM_MODEL, { input });
  } catch (err) {
    logger.error('Replicate SAM 2 auto error', err);
    if (err.status === 429) throw new Error('RATE_LIMIT');
    if (err.status >= 500) throw new Error('API_5XX');
    throw err;
  }

  let maskUrl;
  if (output?.individual_masks?.length) {
    const masks = output.individual_masks;
    let maxPixels = 0;
    let bestBuf = null;
    for (const m of masks) {
      const url = typeof m === 'string' ? m : m?.url;
      if (!url) continue;
      const res = await fetch(url);
      const buf = Buffer.from(await res.arrayBuffer());
      try {
        const { data, info } = await toBinaryRaw(buf);
        let white = 0;
        for (let i = 0; i < data.length; i += info.channels) {
          if (data[i] > 128) white++;
        }
        if (white > maxPixels && white > 0) {
          maxPixels = white;
          bestBuf = buf;
        }
      } catch {
        // ignore individual mask decode issues
      }
    }
    if (bestBuf) {
      try {
        return await deriveDeckRingMask(bestBuf);
      } catch (err) {
        logger.debug('Deck ring derivation failed; falling back to base mask', { message: err?.message });
        return refineMask(bestBuf);
      }
    }
  }
  if (output?.combined_mask) {
    maskUrl = typeof output.combined_mask === 'string' ? output.combined_mask : output.combined_mask.url;
    const res = await fetch(maskUrl);
    const maskBuffer = Buffer.from(await res.arrayBuffer());
    try {
      return await deriveDeckRingMask(maskBuffer);
    } catch (err) {
      logger.debug('Deck ring derivation failed; falling back to base mask', { message: err?.message });
      return refineMask(maskBuffer);
    }
  }
  throw new Error('SAM returned no mask');
}
