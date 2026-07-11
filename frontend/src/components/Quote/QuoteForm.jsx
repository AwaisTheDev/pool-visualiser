import { useState } from 'react';
import { submitEnquiry } from '../../api/index.js';
import { getUserMessage, formatErrorDetail } from '../../utils/errors.js';
import ErrorDisplay from '../ErrorDisplay.jsx';

async function blobToBase64(blob) {
  if (!blob) return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result || '').split(',')[1] || '');
    reader.readAsDataURL(blob);
  });
}

export default function QuoteForm({ selectedStyle, generatedImageBlob, embedConfig, onSubmitted }) {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', postcode: '', message: '' });
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);
  const [success, setSuccess] = useState(false);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!consent) {
      setError('Please agree so we can contact you about your renovation quote.');
      setErrorDetail(null);
      return;
    }

    setLoading(true);
    setError(null);
    setErrorDetail(null);

    try {
      await submitEnquiry({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        postcode: form.postcode.trim(),
        message: form.message.trim(),
        selectedStyle,
        companyName: embedConfig?.companyName,
        notificationEmail: embedConfig?.notificationEmail,
        generatedImageBase64: await blobToBase64(generatedImageBlob),
      });
      setSuccess(true);
      onSubmitted?.();
    } catch (err) {
      setError(getUserMessage(err.message) || err.message);
      setErrorDetail(formatErrorDetail(err));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="p-6 bg-green-50 border border-green-200 rounded-2xl text-green-800">
        <p className="font-medium">Thanks — your quote request has been sent.</p>
        <p className="text-sm mt-1">Our team will be in touch shortly.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="text-lg md:text-xl font-semibold">Request your renovation quote</h2>
      <input type="text" value={selectedStyle} readOnly className="input-readonly" />

      <Field label="Full name *">
        <input type="text" required value={form.fullName} onChange={update('fullName')} className="input" />
      </Field>
      <Field label="Email *">
        <input type="email" required value={form.email} onChange={update('email')} className="input" />
      </Field>
      <Field label="Phone">
        <input type="tel" value={form.phone} onChange={update('phone')} className="input" />
      </Field>
      <Field label="Postcode">
        <input type="text" value={form.postcode} onChange={update('postcode')} className="input" />
      </Field>
      <Field label="Message">
        <textarea value={form.message} onChange={update('message')} rows={3} className="input" />
      </Field>

      <label className="flex items-start gap-2">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
        <span className="text-sm">I agree to my photo and contact details being used to prepare and discuss my quote.</span>
      </label>

      {embedConfig?.privacyUrl && (
        <p className="text-xs text-slate-500">
          <a href={embedConfig.privacyUrl} className="underline" target="_blank" rel="noreferrer">Privacy policy</a>
        </p>
      )}

      <ErrorDisplay message={error} detail={errorDetail} />

      <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
        {loading ? 'Sending…' : 'Send quote request'}
      </button>
    </form>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      {children}
    </div>
  );
}
