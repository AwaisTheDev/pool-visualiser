import { isHeic, heicToPng } from '../utils/heicConverter.js';
import { validateResolution, qualityChecks, preparePreview } from '../utils/imagePrep.js';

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
  const preview = await preparePreview(normalized);
  return {
    width: meta.width,
    height: meta.height,
    warnings,
    previewBase64: preview.toString('base64'),
  };
}
