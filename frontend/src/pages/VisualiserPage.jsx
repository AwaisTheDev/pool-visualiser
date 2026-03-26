import { useState, useEffect, useCallback, useRef } from 'react';
import { clearSession } from '../utils/sessionStorage';
import { getGenerationCount, canGenerate } from '../utils/sessionLimit';
import { validateImage } from '../api/visualiser';
import { getUserMessage } from '../utils/errorMessages';
import StepIndicator from '../components/StepIndicator';
import ImageUpload from '../components/Upload/ImageUpload';
import QuoteForm from '../components/LeadForm/QuoteForm';
import ErrorDisplay, { formatErrorDetail } from '../components/ErrorDisplay';
import styleOptions from '../config/styleOptions.json';

const STEPS = [
  { id: 1, label: 'Upload' },
  { id: 2, label: 'Style & Generate' },
  { id: 3, label: 'Result' },
];

export default function VisualiserPage({ embedConfig }) {
  const [step, setStep] = useState(1);
  const appEnv = (import.meta.env.VITE_APP_ENV || 'development').toLowerCase();

  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [material, setMaterial] = useState('');
  const [colour, setColour] = useState('');
  const [generatedUrl, setGeneratedUrl] = useState(null);
  const [generatedBlob, setGeneratedBlob] = useState(null);
  const [showQuoteModal, setShowQuoteModal] = useState(false);

  const maxGenerations = embedConfig?.maxGenerations ?? 3;
  const generationsUsed = getGenerationCount();
  const atLimit = !canGenerate(maxGenerations);

  const goBack = useCallback(() => {
    if (step === 3) {
      setStep(2);
    } else if (step === 2) {
      setStep(1);
    }
  }, [step]);

  const handleUploadDone = useCallback((file, previewUrl, w) => {
    setUploadFile(file);
    setUploadPreviewUrl(previewUrl);
    setWarnings(w || []);
    setStep(2);
  }, []);

  const handleGenerated = useCallback((url, blob) => {
    setGeneratedUrl(url);
    setGeneratedBlob(blob);
    setStep(3);
  }, []);

  const handleFormSubmitted = useCallback(() => {
    setShowQuoteModal(false);
    clearSession();
  }, []);

  const handleReplaceImage = useCallback((file, previewUrl, newWarnings = []) => {
    setUploadFile(file);
    setUploadPreviewUrl(previewUrl);
    setWarnings(newWarnings);
    setGeneratedUrl(null);
    setGeneratedBlob(null);
    setShowQuoteModal(false);
    setStep(2);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 text-slate-900" style={{ ['--brand-color']: embedConfig?.brandColor || '#0ea5e9' }}>
      <div className="max-w-5xl mx-auto px-4 py-8 md:py-10">
        {embedConfig?.logoUrl && (
          <div className="mb-4 flex justify-center">
            <img src={embedConfig.logoUrl} alt={embedConfig.companyName} className="h-10 object-contain" />
          </div>
        )}
        <h1 className="text-2xl md:text-3xl font-semibold text-center mb-2 tracking-tight">
          {embedConfig?.companyName || 'Pool Renovation Visualiser'}
        </h1>
        <p className="text-center text-slate-500 mb-6">See how your pool area could look after a renovation before you commit.</p>
        {appEnv !== 'production' && (
          <div className="mb-4 flex justify-center">
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-slate-100 border border-slate-200 text-slate-600">
              {appEnv}
            </span>
          </div>
        )}

        <StepIndicator steps={STEPS} currentStep={step} />

        {step === 1 && (
          <ImageUpload
            onDone={handleUploadDone}
            initialPreview={null}
          />
        )}

        {step === 2 && (
          <StyleAndGenerateStep
            uploadFile={uploadFile}
            uploadPreviewUrl={uploadPreviewUrl}
            material={material}
            colour={colour}
            onMaterialChange={setMaterial}
            onColourChange={setColour}
            onGenerated={handleGenerated}
            onBack={goBack}
            onReplaceImage={handleReplaceImage}
            onOpenQuoteModal={() => setShowQuoteModal(true)}
            maxGenerations={maxGenerations}
            generationsUsed={generationsUsed}
            atLimit={atLimit}
          />
        )}

        {step === 3 && generatedUrl && (
          <ResultStep
            beforeUrl={uploadPreviewUrl}
            afterUrl={generatedUrl}
            onBack={goBack}
            onGetQuote={() => setShowQuoteModal(true)}
            onRegenerate={() => setStep(2)}
          />
        )}
      </div>

      {showQuoteModal && (
        <QuoteModal onClose={() => setShowQuoteModal(false)}>
          <QuoteForm
            selectedStyle={material && colour ? `${colour} ${material}` : ''}
            generatedImageBlob={generatedBlob}
            embedConfig={embedConfig}
            onSubmitted={handleFormSubmitted}
          />
        </QuoteModal>
      )}
    </div>
  );
}

function StyleAndGenerateStep({
  uploadFile,
  uploadPreviewUrl,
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
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);
  const [retried, setRetried] = useState(false);
  const [replaceLoading, setReplaceLoading] = useState(false);
  const aspectRatio = 10 / 8;
  const replaceInputRef = useRef(null);

  const handleGenerate = async () => {
    if (atLimit) return;
    setLoading(true);
    setError(null);
    setErrorDetail(null);
    try {
      const { generateImage } = await import('../api/visualiser');
      const { incrementGenerationCount } = await import('../utils/sessionLimit');
      const file = uploadFile;
      if (!file) {
        setError('Please start again from the upload step.');
        return;
      }
      if (!material || !colour) {
        setError('Please select both deck material and colour.');
        return;
      }
      const { blob, retried: r } = await generateImage(file, material, colour);
      incrementGenerationCount();
      setRetried(r);
      const url = URL.createObjectURL(blob);
      onGenerated(url, blob);
    } catch (err) {
      setError(err.message || 'Generation failed');
      setErrorDetail(formatErrorDetail(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReplacePick = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setReplaceLoading(true);
    setError(null);
    setErrorDetail(null);
    try {
      const data = await validateImage(f);
      const nextPreviewUrl = URL.createObjectURL(f);
      onReplaceImage(f, nextPreviewUrl, data.warnings || []);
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
      <div className="lg:col-span-2 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm transition-all duration-300 hover:shadow-md">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onBack} className="text-brand hover:underline font-medium">
            ← Back
          </button>
        </div>
        <div className="space-y-1">
          <h2 className="text-lg md:text-xl font-semibold">Choose your renovation style</h2>
          <p className="text-sm text-slate-500">
            Pick a deck material and colour, then create your preview. Your photo stays visible on the right so you can compare.
          </p>
        </div>
        <div>
          <h3 className="font-medium text-slate-800 mb-2">Deck surface material</h3>
          <div className="grid grid-cols-2 gap-2">
            {styleOptions.materials.map((m) => {
              const name = m.name;
              return (
              <button
                key={name}
                type="button"
                onClick={() => onMaterialChange(name)}
                className={`rounded-xl border text-left overflow-hidden transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] ${material === name ? 'border-brand ring-2 ring-cyan-100 shadow-sm' : 'border-slate-300 bg-white hover:border-slate-400'}`}
              >
                {m.image ? (
                  <img
                    src={m.image}
                    alt={name}
                    className="h-16 w-full object-cover border-b border-slate-200"
                    loading="lazy"
                  />
                ) : (
                  <div
                    className="h-16 w-full border-b border-slate-200"
                    style={{ background: m.preview }}
                  />
                )}
                <div className={`px-3 py-2 text-xs font-medium ${material === name ? 'text-brand' : 'text-slate-700'}`}>
                  {name}
                </div>
              </button>
              );
            })}
          </div>
        </div>
        <div>
          <h3 className="font-medium text-slate-800 mb-2">Deck colour</h3>
          <div className="grid grid-cols-2 gap-2">
            {styleOptions.colours.map((c) => {
              const name = c.name;
              return (
              <button
                key={name}
                type="button"
                onClick={() => onColourChange(name)}
                className={`px-3 py-2 rounded-xl border text-sm transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] flex items-center gap-2 ${colour === name ? 'border-brand ring-2 ring-cyan-100 bg-cyan-50' : 'border-slate-300 bg-white hover:border-slate-400'}`}
              >
                <span
                  className="inline-block w-5 h-5 rounded-full border border-slate-300"
                  style={{ backgroundColor: c.hex }}
                  aria-hidden
                />
                <span className="font-medium">{name}</span>
              </button>
              );
            })}
          </div>
        </div>
        <p className="text-sm text-slate-600">
          Your selection: <strong>{colour || '—'} {material || ''}</strong>
        </p>
        <ErrorDisplay message={error} detail={errorDetail} />
        {atLimit ? (
          <div className="space-y-3">
            <p className="text-amber-700">You have used your free previews. Request a quote and we can help with next steps.</p>
            <button
              type="button"
              onClick={onOpenQuoteModal}
              className="w-full py-3 px-4 rounded-xl font-semibold text-white bg-brand shadow-sm transition-all duration-200 ease-out hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
            >
              Request a quote
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || !material || !colour}
            className="w-full py-3 px-4 rounded-xl font-semibold text-white bg-brand shadow-sm disabled:opacity-50 transition-all duration-200 ease-out hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
          >
            {loading ? 'Creating your renovation preview… (15–30 sec)' : 'Create renovation preview'}
          </button>
        )}
        <p className="text-xs text-slate-500">Free previews used: {generationsUsed} / {maxGenerations}</p>
        {retried && <p className="text-sm text-slate-500">We refined your preview automatically to improve the result.</p>}
      </div>
      <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-4 md:p-5 shadow-sm transition-all duration-300 hover:shadow-md">
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpeg,image/png,image/heic,image/heif"
          className="hidden"
          onChange={handleReplacePick}
        />
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm text-slate-600">Your pool photo</p>
          <button
            type="button"
            onClick={() => replaceInputRef.current?.click()}
            disabled={replaceLoading}
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 bg-white hover:bg-slate-50 transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
          >
            {replaceLoading ? 'Checking…' : 'Use different photo'}
          </button>
        </div>
        {uploadPreviewUrl && (
          <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50" style={{ aspectRatio }}>
            <img
              src={uploadPreviewUrl}
              alt="Before"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        )}
      </div>
      {loading && (
        <div className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-xl w-full rounded-2xl bg-white p-6 md:p-8 shadow-xl border border-slate-200 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-cyan-100 text-cyan-700 text-xl mb-4">
              AI
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">Processing your image with AI</h3>
            <p className="text-slate-600">Please wait while we create your realistic renovation preview. This usually takes 15-30 seconds.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ResultStep({ beforeUrl, afterUrl, onBack, onGetQuote, onRegenerate }) {
  const [previewTab, setPreviewTab] = useState('after');
  const aspectRatio = 10 / 8;

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-brand hover:underline font-medium">
          ← Back
        </button>
        <div className="inline-flex p-1 rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setPreviewTab('before')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-all duration-200 ${previewTab === 'before' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Before
          </button>
          <button
            type="button"
            onClick={() => setPreviewTab('after')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-all duration-200 ${previewTab === 'after' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            After
          </button>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50" style={{ aspectRatio }}>
        <img
          src={previewTab === 'after' ? afterUrl : beforeUrl}
          alt={previewTab === 'after' ? 'After' : 'Before'}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      <div className="flex flex-wrap gap-2 justify-end">
        <button
          type="button"
          onClick={onRegenerate}
          className="px-4 py-2 rounded-xl font-semibold border border-slate-300 bg-white hover:bg-slate-50"
        >
          Regenerate
        </button>
        <button
          type="button"
          onClick={onGetQuote}
          className="px-4 py-2 rounded-xl font-semibold text-white bg-brand shadow-sm"
        >
          Get a quote
        </button>
      </div>
    </div>
  );
}

function QuoteModal({ onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-auto rounded-3xl border border-slate-200 bg-white shadow-2xl transition-all duration-300 ease-out">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-5 md:px-6 py-4 flex items-center justify-between rounded-t-3xl">
          <div>
            <h3 className="text-lg md:text-xl font-semibold text-slate-900">Get your renovation quote</h3>
            <p className="text-sm text-slate-500">Tell us a few details and our team will contact you shortly.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quote form"
            className="h-9 w-9 rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100"
          >
            ×
          </button>
        </div>
        <div className="p-4 md:p-6 bg-slate-50/60 rounded-b-3xl">
          {children}
        </div>
      </div>
    </div>
  );
}

