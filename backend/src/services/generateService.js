import Replicate from 'replicate';
import { prepareForApi } from '../utils/imagePrep.js';
import { cacheKey, getCached, setCached } from '../utils/cacheHelper.js';

const MAX_AUTO_RETRY = 1;
const NANO_BANANA_MODEL = 'google/nano-banana-pro:99256cc418d9ac41854575e2f1c8846ce2defd0c0fb6ff2d5cbc3c826be75bc8';

export function buildPrompt(material, colour) {
  return `
    Renovate only the pool deck surface in this photo.
    Apply a ${colour} ${material} to the pool surround and coping.
    Preserve all other elements exactly: water, sky, garden, fencing, furniture, shadows.
    Photorealistic. Australian residential backyard. No cartoon or illustration style.
  `.trim();
}

/**
 * Generate image via Replicate Nano Banana Pro (Gemini-based). No mask; prompt describes the edit.
 */
async function generateWithNanoBanana(imagePng, prompt, retryCount) {
  if (!process.env.REPLICATE_API_TOKEN) {
    throw new Error('REPLICATE_API_TOKEN_MISSING');
  }
  const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });
  const dataUri = `data:image/png;base64,${imagePng.toString('base64')}`;
  const output = await replicate.run(NANO_BANANA_MODEL, {
    input: {
      prompt,
      image_input: [dataUri],
      output_format: 'png',
      aspect_ratio: '1:1',
      resolution: '2K',
    },
  });
  const imageUrl = Array.isArray(output) ? output[0] : output;
  if (!imageUrl || typeof imageUrl !== 'string') {
    if (retryCount < MAX_AUTO_RETRY) throw new Error('RETRY');
    throw new Error('API_5XX');
  }
  const res = await fetch(imageUrl);
  if (!res.ok) {
    if (res.status >= 500 && retryCount < MAX_AUTO_RETRY) throw new Error('RETRY');
    throw new Error('API_5XX');
  }
  return Buffer.from(await res.arrayBuffer());
}

/**
 * Generate image (Nano Banana / Replicate only).
 */
export async function generateImage(imageBuffer, material, colour, retryCount = 0) {
  const cacheKeyVal = cacheKey(imageBuffer, material, colour);
  const cached = getCached(cacheKeyVal);
  if (cached) return { buffer: cached, retried: false };

  const imagePng = await prepareForApi(imageBuffer);
  const prompt = buildPrompt(material, colour);

  let outBuffer;
  try {
    outBuffer = await generateWithNanoBanana(imagePng, prompt, retryCount);
  } catch (err) {
    if (err.message === 'RETRY' && retryCount < MAX_AUTO_RETRY) {
      return generateImage(imageBuffer, material, colour, retryCount + 1);
    }
    if (err.message === 'API_5XX' && retryCount < MAX_AUTO_RETRY) {
      return generateImage(imageBuffer, material, colour, retryCount + 1);
    }
    throw err;
  }

  if (outBuffer.length < 50 * 1024 && retryCount < MAX_AUTO_RETRY) {
    return generateImage(imageBuffer, material, colour, retryCount + 1);
  }

  setCached(cacheKeyVal, outBuffer);
  return { buffer: outBuffer, retried: retryCount > 0 };
}
