export default function StepIndicator({ steps, currentStep }) {
  return (
    <nav className="mb-8 rounded-2xl border border-slate-200 bg-white/80 backdrop-blur px-3 py-3 shadow-sm" aria-label="Progress">
      <div className="flex items-center justify-center gap-1">
      {steps.map((s, i) => (
        <div key={s.id} className="flex items-center">
          <div
            className={`
              h-9 min-w-9 px-2 rounded-full flex items-center justify-center text-sm font-semibold transition-all
              ${currentStep > s.id ? 'bg-brand text-white shadow-sm' : ''}
              ${currentStep === s.id ? 'bg-brand text-white ring-4 ring-cyan-100 shadow-sm' : ''}
              ${currentStep < s.id ? 'bg-slate-100 text-slate-500 border border-slate-200' : ''}
            `}
            aria-current={currentStep === s.id ? 'step' : undefined}
          >
            {currentStep > s.id ? '✓' : s.id}
          </div>
          <span className={`ml-2 mr-1 hidden md:inline text-sm ${currentStep >= s.id ? 'text-slate-800' : 'text-slate-400'}`}>
            {s.label}
          </span>
          {i < steps.length - 1 && (
            <div
              className={`w-5 md:w-8 h-0.5 mx-0.5 rounded ${currentStep > s.id ? 'bg-brand' : 'bg-slate-200'}`}
              aria-hidden
            />
          )}
        </div>
      ))}
      </div>
    </nav>
  );
}
