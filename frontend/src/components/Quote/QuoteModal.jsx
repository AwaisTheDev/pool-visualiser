export default function QuoteModal({ onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-5 md:px-6 py-4 flex items-center justify-between rounded-t-3xl">
          <div>
            <h3 className="text-lg md:text-xl font-semibold text-slate-900">Get your renovation quote</h3>
            <p className="text-sm text-slate-500">Tell us a few details and our team will contact you shortly.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close quote form" className="h-9 w-9 rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100">
            ×
          </button>
        </div>
        <div className="p-4 md:p-6 bg-slate-50/60 rounded-b-3xl">{children}</div>
      </div>
    </div>
  );
}
