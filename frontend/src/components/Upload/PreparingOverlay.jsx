export default function PreparingOverlay({
  title = 'Preparing your photo',
  message = 'Optimising your image so it works on every phone…',
}) {
  return (
    <div
      className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="max-w-sm w-full rounded-2xl bg-white p-6 md:p-8 shadow-xl border border-slate-200 text-center">
        <div className="mx-auto mb-4 relative inline-flex h-14 w-14 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-cyan-100" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-cyan-600 animate-spin" />
        </div>
        <h3 className="text-xl font-semibold text-slate-900 mb-2">{title}</h3>
        <p className="text-slate-600">{message}</p>
        <div className="mt-5 flex items-center justify-center gap-1.5" aria-hidden>
          <span className="h-2 w-2 rounded-full bg-cyan-500 animate-bounce [animation-delay:-0.2s]" />
          <span className="h-2 w-2 rounded-full bg-cyan-500 animate-bounce [animation-delay:-0.1s]" />
          <span className="h-2 w-2 rounded-full bg-cyan-500 animate-bounce" />
        </div>
        <p className="mt-4 text-xs text-slate-500">This usually takes a few seconds.</p>
      </div>
    </div>
  );
}
