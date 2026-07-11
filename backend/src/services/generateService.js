import Replicate from 'replicate';
import { env } from '../config/env.js';
import { prepareForApi } from '../utils/imagePrep.js';
import { cacheKey, getCached, setCached } from '../utils/cacheHelper.js';
import { logger } from '../utils/logger.js';

const MAX_AUTO_RETRY = 1;
const NANO_BANANA_MODEL =
  'google/nano-banana-pro:99256cc418d9ac41854575e2f1c8846ce2defd0c0fb6ff2d5cbc3c826be75bc8';

export function buildPrompt(material, colour) {
  return `
    Renovate only the pool deck surface in this photo.
    Apply a ${colour} ${material} to the pool surround and coping.
    Preserve all other elements exactly: water, sky, garden, fencing, furniture, shadows.
    Photorealistic. Australian residential backyard. No cartoon or illustration style.
  `.trim();
}

async function runReplicate(imagePng, prompt) {
  if (!env.replicateToken) {
    throw new Error('REPLICATE_API_TOKEN_MISSING');
  }

  const replicate = new Replicate({ auth: env.replicateToken });
  const dataUri = `data:image/png;base64,${imagePng.toString('base64')}`;

  const output = await replicate.run(NANO_BANANA_MODEL, {
    input: {
      prompt,
      image_input: [dataUri],
      output_format: 'png',
      aspect_ratio: '1:1',
      resolution: env.generateResolution,
    },
  });

  const imageUrl = Array.isArray(output) ? output[0] : output;
  if (!imageUrl || typeof imageUrl !== 'string') {
    throw new Error('RETRY');
  }

  const res = await fetch(imageUrl);
  if (!res.ok) {
    if (res.status >= 500) throw new Error('RETRY');
    throw new Error('API_5XX');
  }

  return Buffer.from(await res.arrayBuffer());
}

export async function generateImage(imageBuffer, material, colour, retryCount = 0) {
  const key = cacheKey(imageBuffer, material, colour);
  const cached = getCached(key);
  if (cached) return { buffer: cached, retried: false };

  const imagePng = await prepareForApi(imageBuffer);
  const prompt = buildPrompt(material, colour);

  try {
    const outBuffer = await runReplicate(imagePng, prompt);

    if (outBuffer.length < 50 * 1024 && retryCount < MAX_AUTO_RETRY) {
      return generateImage(imageBuffer, material, colour, retryCount + 1);
    }

    setCached(key, outBuffer);
    return { buffer: outBuffer, retried: retryCount > 0 };
  } catch (err) {
    if (err.message === 'RETRY' && retryCount < MAX_AUTO_RETRY) {
      return generateImage(imageBuffer, material, colour, retryCount + 1);
    }
    if (err.message === 'API_5XX' && retryCount < MAX_AUTO_RETRY) {
      return generateImage(imageBuffer, material, colour, retryCount + 1);
    }
    logger.error('Generate failed', err);
    throw err;
  }
}
