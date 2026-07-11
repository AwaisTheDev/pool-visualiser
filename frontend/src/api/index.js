import { apiFetch, throwIfNotOk } from './client.js';

export async function validateImage(file) {
  const form = new FormData();
  form.append('image', file);
  const res = await apiFetch('/api/upload/validate', { method: 'POST', body: form });
  await throwIfNotOk(res, 'Validation failed');
  return res.json();
}

export async function generateImage(file, material, colour) {
  const form = new FormData();
  form.append('image', file);
  form.append('material', material);
  form.append('colour', colour);
  const res = await apiFetch('/api/generate', { method: 'POST', body: form });
  const retried = res.headers.get('X-Retried') === '1';
  await throwIfNotOk(res, 'Generation failed');
  const blob = await res.blob();
  return { blob, retried };
}

export async function submitEnquiry(payload) {
  const res = await apiFetch('/api/enquiry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await throwIfNotOk(res, 'FORM_SUBMIT_FAILED');
  return res.json();
}
