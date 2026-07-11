export default function GenerationOverlay({ message, progress, elapsedSec }) {
  return (
    <div className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-2xl bg-white p-6 md:p-8 shadow-xl border border-slate-200 text-center">
        <div className="mx-auto mb-4 relative inline-flex h-14 w-14 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-cyan-100" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-cyan-600 animate-spin" />
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-cyan-100 text-cyan-700 text-base font-semibold">
            AI
          </div>
        </div>
        <h3 className="text-xl font-semibold text-slate-900 mb-2">Processing your image with AI</h3>
        <p className="text-slate-600">{message}</p>
        <p className="text-sm text-slate-500 mb-4">This usually takes 15–30 seconds.</p>
        <div className="mb-4 flex items-center justify-center gap-1.5" aria-hidden>
          <span className="h-2 w-2 rounded-full bg-cyan-500 animate-bounce [animation-delay:-0.2s]" />
          <span className="h-2 w-2 rounded-full bg-cyan-500 animate-bounce [animation-delay:-0.1s]" />
          <span className="h-2 w-2 rounded-full bg-cyan-500 animate-bounce" />
        </div>
        <div
          className="w-full rounded-full bg-slate-200 h-2 overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div className="h-full bg-brand transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
          <span>{progress}%</span>
          <span>{elapsedSec}s elapsed</span>
        </div>
      </div>
    </div>
  );
}
