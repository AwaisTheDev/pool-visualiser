import crypto from 'crypto';

const cache = new Map();
const TTL_MS = 60 * 60 * 1000; // 1 hour

export function cacheKey(imageBuffer, material, colour) {
  const hash = crypto.createHash('md5');
  hash.update(imageBuffer);
  hash.update(material || '');
  hash.update(colour || '');
  return hash.digest('hex');
}

export function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.buffer;
}

export function setCached(key, buffer) {
  cache.set(key, { buffer, expires: Date.now() + TTL_MS });
}
