import convert from 'heic-convert';
import { logger } from './logger.js';

const HEIC_BRANDS = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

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
 * Check if buffer is HEIC/HEIF by ftyp brand (ISO BMFF).
 * Layout: [size:4][ftyp:4][major_brand:4]...
 */
export function isHeic(buffer) {
  if (!buffer || buffer.length < 12) return false;
  if (buffer.toString('ascii', 4, 8) !== 'ftyp') return false;

  const brand = buffer.toString('ascii', 8, 12);
  if (HEIC_BRANDS.has(brand)) return true;

  // Compatible brands start after major_brand (8) + minor_version (12).
  const boxSize = buffer.readUInt32BE(0);
  const end = Math.min(buffer.length, boxSize >= 16 ? boxSize : buffer.length);
  for (let offset = 16; offset + 4 <= end; offset += 4) {
    if (HEIC_BRANDS.has(buffer.toString('ascii', offset, offset + 4))) return true;
  }
  return false;
}
