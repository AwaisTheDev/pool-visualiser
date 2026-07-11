import { useCallback, useState } from 'react';
import { STEPS } from '../constants.js';
import { canGenerate, getGenerationCount, resetGenerationCount } from '../utils/generationLimit.js';
import StepIndicator from '../components/StepIndicator.jsx';
import ImageUpload from '../components/Upload/ImageUpload.jsx';
import StyleAndGenerateStep from '../components/Generate/StyleAndGenerateStep.jsx';
import ResultStep from '../components/Result/ResultStep.jsx';
import QuoteModal from '../components/Quote/QuoteModal.jsx';
import QuoteForm from '../components/Quote/QuoteForm.jsx';

export default function VisualiserPage({ embedConfig }) {
  const appEnv = (import.meta.env.VITE_APP_ENV || 'development').toLowerCase();
  const [step, setStep] = useState(1);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState(null);
  const [uploadWarnings, setUploadWarnings] = useState([]);
  const [material, setMaterial] = useState('');
  const [colour, setColour] = useState('');
  const [generatedUrl, setGeneratedUrl] = useState(null);
  const [generatedBlob, setGeneratedBlob] = useState(null);
  const [showQuoteModal, setShowQuoteModal] = useState(false);

  const maxGenerations = embedConfig?.maxGenerations ?? 3;
  const generationsUsed = getGenerationCount();
  const atLimit = !canGenerate(maxGenerations);
  const brandColor = embedConfig?.brandColor || '#0ea5e9';

  const goBack = useCallback(() => setStep((s) => Math.max(1, s - 1)), []);

  const handleUploadDone = useCallback((file, previewUrl, warnings = []) => {
    setUploadFile(file);
    setUploadPreviewUrl(previewUrl);
    setUploadWarnings(warnings);
    setGeneratedUrl(null);
    setGeneratedBlob(null);
    setStep(2);
  }, []);

  const handleGenerated = useCallback((url, blob) => {
    setGeneratedUrl(url);
    setGeneratedBlob(blob);
    setStep(3);
  }, []);

  const handleReplaceImage = useCallback((file, previewUrl, warnings = []) => {
    setUploadFile(file);
    setUploadPreviewUrl(previewUrl);
    setUploadWarnings(warnings);
    setGeneratedUrl(null);
    setGeneratedBlob(null);
    setShowQuoteModal(false);
    setStep(2);
  }, []);

  const handleFormSubmitted = useCallback(() => {
    setShowQuoteModal(false);
    resetGenerationCount();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 text-slate-900" style={{ '--brand-color': brandColor }}>
      <div className="max-w-5xl mx-auto px-4 py-8 md:py-10">
        {embedConfig?.logoUrl && (
          <div className="mb-4 flex justify-center">
            <img src={embedConfig.logoUrl} alt={embedConfig.companyName} className="h-10 object-contain" />
          </div>
        )}

        <h1 className="text-2xl md:text-3xl font-semibold text-center mb-2 tracking-tight">
          {embedConfig?.companyName || 'Pool Renovation Visualiser'}
        </h1>
        <p className="text-center text-slate-500 mb-6">
          See how your pool area could look after a renovation before you commit.
        </p>

        {appEnv !== 'production' && (
          <div className="mb-4 flex justify-center">
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-slate-100 border border-slate-200 text-slate-600">
              {appEnv}
            </span>
          </div>
        )}

        <StepIndicator steps={STEPS} currentStep={step} />

        {step === 1 && <ImageUpload onDone={handleUploadDone} />}

        {step === 2 && (
          <StyleAndGenerateStep
            uploadFile={uploadFile}
            uploadPreviewUrl={uploadPreviewUrl}
            uploadWarnings={uploadWarnings}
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
