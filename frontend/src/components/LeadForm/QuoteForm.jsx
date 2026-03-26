import { useState } from 'react';
import { submitEnquiry } from '../../api/visualiser';
import { getUserMessage } from '../../utils/errorMessages';
import ErrorDisplay, { formatErrorDetail } from '../ErrorDisplay';

export default function QuoteForm({ selectedStyle, generatedImageBlob, embedConfig, onSubmitted }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [postcode, setPostcode] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);
  const [success, setSuccess] = useState(false);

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
      let imageBase64 = null;
      if (generatedImageBlob) {
        imageBase64 = await new Promise((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve((r.result || '').split(',')[1] || '');
          r.readAsDataURL(generatedImageBlob);
        });
      }
      await submitEnquiry({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        postcode: postcode.trim(),
        message: message.trim(),
        selectedStyle,
        companyName: embedConfig?.companyName,
        notificationEmail: embedConfig?.notificationEmail,
        generatedImageBase64: imageBase64,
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
        <p className="font-medium">Thanks - your quote request has been sent.</p>
        <p className="text-sm mt-1">Our team will be in touch shortly.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="text-lg md:text-xl font-semibold">Request your renovation quote</h2>
      <input type="text" name="style" value={selectedStyle} readOnly className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-600" />
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Full name *</label>
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-200"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-200"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-200" />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Postcode</label>
        <input type="text" value={postcode} onChange={(e) => setPostcode(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-200" />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Message</label>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-200" />
      </div>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
        <span className="text-sm">
          I agree to my photo and contact details being used to prepare and discuss my quote.
        </span>
      </label>
      <p className="text-xs text-slate-500">
        <a href={embedConfig?.privacyUrl || '#'} className="underline">Privacy policy</a>
      </p>
      <ErrorDisplay message={error} detail={errorDetail} />
      <button type="submit" disabled={loading} className="w-full py-3 px-4 rounded-xl font-semibold text-white bg-brand shadow-sm disabled:opacity-50 transition-all duration-200 ease-out hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]">
        {loading ? 'Sending…' : 'Send quote request'}
      </button>
    </form>
  );
}
