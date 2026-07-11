import { useState } from 'react';
import { PHOTO_ASPECT_RATIO } from '../../constants.js';

export default function ResultStep({ beforeUrl, afterUrl, onBack, onGetQuote, onRegenerate }) {
  const [tab, setTab] = useState('after');

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-brand hover:underline font-medium">
          ← Back
        </button>
        <div className="inline-flex p-1 rounded-xl border border-slate-200 bg-white">
          {['before', 'after'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 text-sm rounded-lg capitalize transition-all duration-200 ${
                tab === key ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50" style={{ aspectRatio: PHOTO_ASPECT_RATIO }}>
        <img
          src={tab === 'after' ? afterUrl : beforeUrl}
          alt={tab === 'after' ? 'After renovation' : 'Before renovation'}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      <div className="flex flex-wrap gap-2 justify-end">
        <button type="button" onClick={onRegenerate} className="btn-secondary">
          Regenerate
        </button>
        <button type="button" onClick={onGetQuote} className="btn-primary">
          Get a quote
        </button>
      </div>
    </div>
  );
}
