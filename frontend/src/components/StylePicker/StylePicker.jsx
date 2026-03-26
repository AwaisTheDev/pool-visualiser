import { useState } from 'react';
import styleOptions from '../../config/styleOptions.json';

export default function StylePicker({ onDone, onBack, initialMaterial, initialColour }) {
  const [material, setMaterial] = useState(initialMaterial || '');
  const [colour, setColour] = useState(initialColour || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (material && colour) onDone(material, colour);
  };

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-brand hover:underline font-medium">
          ← Back
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <h3 className="font-medium text-slate-800 mb-2">Deck surface material</h3>
          <div className="flex flex-wrap gap-2">
            {styleOptions.materials.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMaterial(m)}
                className={`px-3 py-2 rounded-xl border text-sm transition-all ${material === m ? 'bg-brand text-white border-brand shadow-sm' : 'border-slate-300 bg-white hover:border-slate-400'}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-medium text-slate-800 mb-2">Deck colour</h3>
          <div className="flex flex-wrap gap-2">
            {styleOptions.colours.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColour(c)}
                className={`px-3 py-2 rounded-xl border text-sm transition-all ${colour === c ? 'bg-brand text-white border-brand shadow-sm' : 'border-slate-300 bg-white hover:border-slate-400'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={!material || !colour}
          className="w-full py-3 px-4 rounded-xl font-semibold text-white bg-brand shadow-sm disabled:opacity-50"
        >
          Next: Generate preview
        </button>
      </form>
    </div>
  );
}
