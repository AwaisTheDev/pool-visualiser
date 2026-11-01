import { useRef, useState } from 'react';
import { generateImage, validateImage } from '../../api/index.js';
import { ACCEPTED_IMAGE_INPUT, PHOTO_ASPECT_RATIO, WARNING_MESSAGES } from '../../constants.js';
import { useGenerationProgress } from '../../hooks/useGenerationProgress.js';
import { getUserMessage, formatErrorDetail } from '../../utils/errors.js';
import { getImageFileError, previewUrlFromValidate } from '../../utils/imageFile.js';
import { incrementGenerationCount } from '../../utils/generationLimit.js';
import ErrorDisplay from '../ErrorDisplay.jsx';
import PreparingOverlay from '../Upload/PreparingOverlay.jsx';
import StylePicker from '../Style/StylePicker.jsx';
import GenerationOverlay from './GenerationOverlay.jsx';

export default function StyleAndGenerateStep({
  uploadFile,
  uploadPreviewUrl,
  uploadWarnings = [],
  material,
  colour,
  onMaterialChange,
  onColourChange,
  onGenerated,
  onBack,
  onReplaceImage,
  onOpenQuoteModal,
  maxGenerations,
  generationsUsed,
  atLimit,
}) {
  const [loading, setLoading] = useState(false);
  const [replaceLoading, setReplaceLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);
  const [retried, setRetried] = useState(false);
  const replaceInputRef = useRef(null);
  const { progress, elapsedSec, message, setProgress } = useGenerationProgress(loading);

  const handleGenerate = async () => {
    if (atLimit || !uploadFile) return;
    if (!material || !colour) {
      setError('Please select both deck material and colour.');
      return;
    }

    setLoading(true);
    setProgress(8);
    setError(null);
    setErrorDetail(null);

    try {
      const { blob, retried: wasRetried } = await generateImage(uploadFile, material, colour);
      setProgress(100);
      incrementGenerationCount();
      setRetried(wasRetried);
      onGenerated(URL.createObjectURL(blob), blob);
    } catch (err) {
      setError(getUserMessage(err.message) || err.message || 'Generation failed');
      setErrorDetail(formatErrorDetail(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReplacePick = async (e) => {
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

    setReplaceLoading(true);

    try {
      const data = await validateImage(file);
      onReplaceImage(
        file,
        previewUrlFromValidate(data, file),
        (data.warnings || []).map((code) => WARNING_MESSAGES[code] || code)
      );
    } catch (err) {
      setError(getUserMessage(err.message) || 'Validation failed. Please try again.');
      setErrorDetail(formatErrorDetail(err));
    } finally {
      setReplaceLoading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
      <div className="lg:col-span-2 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
        <button type="button" onClick={onBack} className="text-brand hover:underline font-medium">
          ← Back
        </button>

        <div className="space-y-1">
          <h2 className="text-lg md:text-xl font-semibold">Choose your renovation style</h2>
          <p className="text-sm text-slate-500">
            Pick a deck material and colour, then create your preview.
          </p>
        </div>

        <StylePicker
          material={material}
          colour={colour}
          onMaterialChange={onMaterialChange}
          onColourChange={onColourChange}
        />

        <p className="text-sm text-slate-600">
          Your selection: <strong>{colour || '—'} {material || ''}</strong>
        </p>

        <ErrorDisplay message={error} detail={errorDetail} />

        {uploadWarnings.length > 0 && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
            {uploadWarnings.map((msg) => (
              <p key={msg} className="text-amber-900 text-sm">{msg}</p>
            ))}
          </div>
        )}

        {atLimit ? (
          <div className="space-y-3">
            <p className="text-amber-700">You have used your free previews. Request a quote and we can help with next steps.</p>
            <button type="button" onClick={onOpenQuoteModal} className="btn-primary w-full">
              Request a quote
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || !material || !colour}
            className="btn-primary w-full disabled:opacity-50"
          >
            {loading ? 'Creating your renovation preview… (15–30 sec)' : 'Create renovation preview'}
          </button>
        )}

        <p className="text-xs text-slate-500">Free previews used: {generationsUsed} / {maxGenerations}</p>
        {retried && <p className="text-sm text-slate-500">We refined your preview automatically to improve the result.</p>}
      </div>

      <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-4 md:p-5 shadow-sm">
        <input
          ref={replaceInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_INPUT}
          className="hidden"
          onChange={handleReplacePick}
        />
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm text-slate-600">Your pool photo</p>
          <button
            type="button"
            onClick={() => replaceInputRef.current?.click()}
            disabled={replaceLoading}
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 bg-white hover:bg-slate-50"
          >
            {replaceLoading ? 'Checking…' : 'Use different photo'}
          </button>
        </div>
        {uploadPreviewUrl && (
          <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50" style={{ aspectRatio: PHOTO_ASPECT_RATIO }}>
            <img src={uploadPreviewUrl} alt="Before" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        )}
      </div>

      {replaceLoading && <PreparingOverlay />}
      {loading && <GenerationOverlay message={message} progress={progress} elapsedSec={elapsedSec} />}
    </div>
  );
}
