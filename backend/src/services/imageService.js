import { isHeic, heicToPng } from '../utils/heicConverter.js';
import { validateResolution, qualityChecks } from '../utils/imagePrep.js';

export async function normalizeUploadBuffer(buffer) {
  if (!buffer) {
    throw new Error('NO_IMAGE');
  }
  if (isHeic(buffer)) {
    return heicToPng(buffer);
  }
  return buffer;
}

export async function validateUpload(buffer) {
  const normalized = await normalizeUploadBuffer(buffer);
  const meta = await validateResolution(normalized);
  const warnings = await qualityChecks(normalized);
  return {
    buffer: normalized,
    width: meta.width,
    height: meta.height,
    warnings,
  };
}
