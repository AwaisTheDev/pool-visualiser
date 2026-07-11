import { formatErrorDetail } from '../utils/errors.js';

export { formatErrorDetail };

export default function ErrorDisplay({ message, detail, className = '' }) {
  if (!message && !detail) return null;
  const isDev = import.meta.env.DEV;

  return (
    <section className={`rounded-lg border border-red-200 bg-red-50/80 ${className}`} aria-live="polite" aria-label="Error">
      {message && <p className="p-3 text-red-800 font-medium">{message}</p>}
      {isDev && detail && (
        <pre className="p-3 pt-0 text-xs text-red-900 overflow-auto max-h-48 border-t border-red-200 whitespace-pre-wrap break-words font-mono">
          {typeof detail === 'string' ? detail : JSON.stringify(detail, null, 2)}
        </pre>
      )}
    </section>
  );
}
