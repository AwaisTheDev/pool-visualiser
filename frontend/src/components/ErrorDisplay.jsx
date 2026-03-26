/**
 * Builds a string with real error details for dev (message, stack, API body.detail).
 */
export function formatErrorDetail(err) {
  if (!err) return null;
  const parts = [];
  if (err.body?.detail) {
    parts.push('Server: ' + err.body.detail);
    if (err.body?.stack) parts.push('\n' + err.body.stack);
  }
  parts.push(err.message || String(err));
  if (err.stack) parts.push('\n' + err.stack);
  if (err.response !== undefined) parts.push('\nResponse: ' + JSON.stringify(err.response, null, 2));
  if (err.body !== undefined) parts.push('\nBody: ' + JSON.stringify(err.body, null, 2));
  return parts.join('');
}

/**
 * Shows user-facing error message and, in dev, the real error details below.
 */
export default function ErrorDisplay({ message, detail, className = '' }) {
  if (!message && !detail) return null;
  const isDev = import.meta.env.DEV;

  return (
    <section
      className={`mt-4 rounded-lg border border-red-200 bg-red-50/80 ${className}`}
      aria-live="polite"
      aria-label="Error"
    >
      {message && (
        <p className="p-3 text-red-800 font-medium">{message}</p>
      )}
      {isDev && detail && (
        <pre className="p-3 pt-0 text-xs text-red-900 overflow-auto max-h-48 border-t border-red-200 whitespace-pre-wrap break-words font-mono">
          {typeof detail === 'string' ? detail : JSON.stringify(detail, null, 2)}
        </pre>
      )}
    </section>
  );
}
