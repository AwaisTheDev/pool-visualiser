import { useState, useRef } from 'react';
import { validateImage } from '../../api/index.js';
import { ACCEPTED_IMAGE_INPUT, ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES, WARNING_MESSAGES } from '../../constants.js';
import { getUserMessage, formatErrorDetail } from '../../utils/errors.js';
import ErrorDisplay from '../ErrorDisplay.jsx';

export default function ImageUpload({ onDone }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const inputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setErrorDetail(null);
    setWarnings([]);

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setError(getUserMessage('WRONG_FORMAT'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(getUserMessage('FILE_TOO_LARGE'));
      return;
    }

    setLoading(true);
    try {
      const data = await validateImage(file);
      const mappedWarnings = (data.warnings || []).map((code) => WARNING_MESSAGES[code] || code);
      setWarnings(mappedWarnings);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      onDone(file, url, mappedWarnings);
    } catch (err) {
      setError(getUserMessage(err.message) || 'Validation failed. Please try again.');
      setErrorDetail(formatErrorDetail(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <div className="space-y-1">
        <h2 className="text-lg md:text-xl font-semibold text-slate-900">Upload your pool photo</h2>
        <p className="text-sm text-slate-500">Get a quick visual preview of your renovated pool area.</p>
      </div>

      <div
        className="border-2 border-dashed border-slate-300 rounded-2xl p-8 md:p-10 text-center hover:border-brand hover:bg-slate-50/70 transition-all cursor-pointer"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        role="button"
        tabIndex={0}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_INPUT}
          className="hidden"
          onChange={handleFileChange}
          disabled={loading}
        />
        {loading && <p className="text-slate-600 font-medium">Preparing your photo…</p>}
        {!loading && !previewUrl && (
          <div className="space-y-2">
            <p className="text-slate-700 font-medium">Drop photo here or tap to browse</p>
            <p className="text-sm text-slate-500">Use a clear photo of the pool area (JPG, PNG or HEIC, max 10MB)</p>
          </div>
        )}
        {!loading && previewUrl && (
          <div className="space-y-2">
            <img src={previewUrl} alt="Upload preview" className="max-h-72 mx-auto rounded-xl object-contain border border-slate-200 shadow-sm" />
            <p className="text-sm text-slate-500">Tap to change photo</p>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Your photo is only used to create your preview and is not stored after your session.
      </p>

      <ErrorDisplay message={error} detail={errorDetail} />

      {warnings.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
          {warnings.map((msg) => (
            <p key={msg} className="text-amber-900 text-sm">{msg}</p>
          ))}
        </div>
      )}
    </div>
  );
}
