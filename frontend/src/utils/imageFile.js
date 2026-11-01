import { ACCEPTED_IMAGE_EXTENSIONS, ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from '../constants.js';

function extensionOf(filename = '') {
  const i = filename.lastIndexOf('.');
  return i >= 0 ? filename.slice(i).toLowerCase() : '';
}

/**
 * Mobile cameras often omit MIME type or use octet-stream for HEIC/JPEG.
 * Accept by MIME when present, otherwise fall back to file extension.
 */
export function isAcceptedImageFile(file) {
  if (!file) return false;
  const mime = (file.type || '').toLowerCase();
  if (ACCEPTED_IMAGE_TYPES.includes(mime)) return true;
  if (!mime || mime === 'application/octet-stream') {
    return ACCEPTED_IMAGE_EXTENSIONS.includes(extensionOf(file.name));
  }
  return ACCEPTED_IMAGE_EXTENSIONS.includes(extensionOf(file.name));
}

export function getImageFileError(file) {
  if (!file) return 'WRONG_FORMAT';
  if (!isAcceptedImageFile(file)) return 'WRONG_FORMAT';
  if (file.size > MAX_UPLOAD_BYTES) return 'FILE_TOO_LARGE';
  return null;
}

export function previewUrlFromValidate(data, file) {
  if (data?.previewBase64) {
    return `data:image/jpeg;base64,${data.previewBase64}`;
  }
  return URL.createObjectURL(file);
}
