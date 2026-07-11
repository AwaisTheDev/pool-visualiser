import styleOptions from '../../config/styleOptions.json';

export default function StylePicker({ material, colour, onMaterialChange, onColourChange }) {
  return (
    <>
      <div>
        <h3 className="text-sm font-medium text-slate-700 mb-2">Deck surface material</h3>
        <div className="grid grid-cols-3 gap-2">
          {styleOptions.materials.map((m) => (
            <button
              key={m.name}
              type="button"
              onClick={() => onMaterialChange(m.name)}
              className={`rounded-xl border text-left overflow-hidden transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] ${
                material === m.name
                  ? 'border-brand ring-2 ring-cyan-100 shadow-sm'
                  : 'border-slate-300 bg-white hover:border-slate-400'
              }`}
            >
              {m.image ? (
                <img src={m.image} alt={m.name} className="h-16 w-full object-cover border-b border-slate-200" loading="lazy" />
              ) : (
                <div className="h-16 w-full border-b border-slate-200" style={{ background: m.preview }} />
              )}
              <div className={`px-3 py-2 text-xs font-medium ${material === m.name ? 'text-brand' : 'text-slate-700'}`}>
                {m.name}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-slate-700 mb-2">Deck colour</h3>
        <div className="grid grid-cols-2 gap-2">
          {styleOptions.colours.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => onColourChange(c.name)}
              className={`px-3 py-2 rounded-xl border text-sm transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] flex items-center gap-2 ${
                colour === c.name
                  ? 'border-brand ring-2 ring-cyan-100 bg-cyan-50'
                  : 'border-slate-300 bg-white hover:border-slate-400'
              }`}
            >
              <span
                className="inline-block w-5 h-5 rounded-full border border-slate-300"
                style={{ backgroundColor: c.hex }}
                aria-hidden
              />
              <span className="font-medium">{c.name}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
