import convert from 'heic-convert';
import { logger } from './logger.js';

/**
 * Convert HEIC/HEIF buffer to PNG buffer.
 * @param {Buffer} buffer - Raw HEIC file buffer
 * @returns {Promise<Buffer>} PNG buffer
 */
export async function heicToPng(buffer) {
  try {
    const output = await convert({
      buffer,
      format: 'PNG',
      quality: 0.9,
    });
    return Buffer.from(output);
  } catch (err) {
    logger.error('HEIC conversion failed', err);
    throw new Error('Unable to process this image format.');
  }
}

/**
 * Check if buffer is HEIC by magic bytes.
 */
export function isHeic(buffer) {
  if (!buffer || buffer.length < 12) return false;
  const brand = buffer.toString('ascii', 8, 12);
  return brand === 'ftyp' && (
    buffer.toString('ascii', 4, 8).includes('heic') ||
    buffer.toString('ascii', 4, 8).includes('mif1')
  );
}
