const API_URL = import.meta.env.VITE_API_URL || '';

function throwApiError(res, data, defaultMsg) {
  const err = new Error(data?.error || defaultMsg);
  err.response = { status: res.status, statusText: res.statusText };
  err.body = data;
  throw err;
}

function getBase() {
  if (typeof window !== 'undefined' && window.__POOL_VISUALISER_API__) {
    return window.__POOL_VISUALISER_API__;
  }
  return API_URL || '';
}

export async function validateImage(file) {
  const form = new FormData();
  form.append('image', file);
  const res = await fetch(`${getBase()}/api/upload/validate`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data, 'Validation failed');
  return data;
}

export async function getMask(imageFile, selection) {
  const form = new FormData();
  form.append('image', imageFile);
  form.append('selectionType', selection.type);
  if (selection.type === 'points') {
    form.append('points', JSON.stringify(selection.points));
  } else if (selection.type === 'mask' && selection.maskBase64) {
    form.append('maskImage', selection.maskBase64);
  } else if (selection.type !== 'auto') {
    throw new Error('Invalid selection');
  }
  const res = await fetch(`${getBase()}/api/mask`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throwApiError(res, data, 'Mask failed');
  }
  return res.blob();
}

export async function generateImage(imageFile, material, colour) {
  const form = new FormData();
  form.append('image', imageFile);
  form.append('material', material);
  form.append('colour', colour);
  const res = await fetch(`${getBase()}/api/generate`, {
    method: 'POST',
    body: form,
  });
  const retried = res.headers.get('X-Retried') === '1';
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throwApiError(res, data, 'Generation failed');
  }
  const blob = await res.blob();
  return { blob, retried };
}

export async function submitEnquiry(payload) {
  const res = await fetch(`${getBase()}/api/enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data, 'FORM_SUBMIT_FAILED');
  return data;
}
