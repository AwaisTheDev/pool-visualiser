import { useState, useRef } from 'react';
import { validateImage } from '../../api/visualiser';
import { getUserMessage } from '../../utils/errorMessages';
import ErrorDisplay, { formatErrorDetail } from '../ErrorDisplay';

const ACCEPT = 'image/jpeg,image/png,image/heic,image/heif';
const MAX_SIZE = 10 * 1024 * 1024;

const WARNING_MESSAGES = {
  BLUR: 'Your photo looks a little blurry, so the preview may be less accurate.',
  DARK: 'The photo is quite dark, which can affect preview quality.',
  BRIGHT: 'The photo is very bright, which can affect preview quality.',
};

export default function ImageUpload({ onDone, initialPreview }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(initialPreview || null);
  const [warnings, setWarnings] = useState([]);
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  const handleFileChange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError(null);
    setErrorDetail(null);
    setWarnings([]);

    if (!['image/jpeg', 'image/png', 'image/heic', 'image/heif'].includes(f.type)) {
      setError(getUserMessage('WRONG_FORMAT'));
      return;
    }
    if (f.size > MAX_SIZE) {
      setError(getUserMessage('FILE_TOO_LARGE'));
      return;
    }

    setLoading(true);
    try {
      const data = await validateImage(f);
      const w = (data.warnings || []).map((code) => WARNING_MESSAGES[code] || code);
      setWarnings(w);
      setFile(f);
      const nextPreviewUrl = URL.createObjectURL(f);
      setPreviewUrl(nextPreviewUrl);
      // Move to the next step automatically after successful validation.
      onDone(f, nextPreviewUrl, w);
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
          accept={ACCEPT}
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
          {warnings.map((msg, i) => (
            <p key={i} className="text-amber-900 text-sm">{msg}</p>
          ))}
        </div>
      )}
    </div>
  );
}
