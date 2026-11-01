import { useState, useRef } from 'react';
import { validateImage } from '../../api/index.js';
import { ACCEPTED_IMAGE_INPUT, WARNING_MESSAGES } from '../../constants.js';
import { getUserMessage, formatErrorDetail } from '../../utils/errors.js';
import { getImageFileError, previewUrlFromValidate } from '../../utils/imageFile.js';
import ErrorDisplay from '../ErrorDisplay.jsx';
import PreparingOverlay from './PreparingOverlay.jsx';

export default function ImageUpload({ onDone }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);
  const inputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setErrorDetail(null);

    const fileError = getImageFileError(file);
    if (fileError) {
      setError(getUserMessage(fileError));
      e.target.value = '';
      return;
    }

    setLoading(true);
    try {
      const data = await validateImage(file);
      const mappedWarnings = (data.warnings || []).map((code) => WARNING_MESSAGES[code] || code);
      const url = previewUrlFromValidate(data, file);
      setPreviewUrl(url);
      onDone(file, url, mappedWarnings);
    } catch (err) {
      setError(getUserMessage(err.message) || 'Validation failed. Please try again.');
      setErrorDetail(formatErrorDetail(err));
    } finally {
      setLoading(false);
      e.target.value = '';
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
        onClick={() => !loading && inputRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && !loading && inputRef.current?.click()}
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
        {!previewUrl && (
          <div className="space-y-2">
            <p className="text-slate-700 font-medium">Drop photo here or tap to browse</p>
            <p className="text-sm text-slate-500">
              Use a clear photo of the pool area (JPG, PNG, WebP or HEIC, max 10MB)
            </p>
          </div>
        )}
        {previewUrl && (
          <div className="space-y-2">
            <img
              src={previewUrl}
              alt="Upload preview"
              className="max-h-72 mx-auto rounded-xl object-contain border border-slate-200 shadow-sm"
            />
            <p className="text-sm text-slate-500">Tap to change photo</p>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Your photo is only used to create your preview and is not stored after your session.
      </p>

      <ErrorDisplay message={error} detail={errorDetail} />

      {loading && <PreparingOverlay />}
    </div>
  );
}
