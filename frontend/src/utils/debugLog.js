const isDev = import.meta.env.DEV;
const API_BASE = import.meta.env.VITE_API_URL || '';

function getBase() {
  if (typeof window !== 'undefined' && window.__POOL_VISUALISER_API__) {
    return window.__POOL_VISUALISER_API__;
  }
  return API_BASE;
}

function send(level, message, detail) {
  if (!isDev) return;
  try {
    fetch(`${getBase()}/api/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level, message, detail }),
    }).catch(() => {});
  } catch (_) {}
}

export const debugLog = {
  debug: (message, detail) => {
    console.debug('[DEBUG]', message, detail ?? '');
    send('debug', message, detail);
  },
  info: (message, detail) => {
    console.log('[INFO]', message, detail ?? '');
    send('info', message, detail);
  },
  warn: (message, detail) => {
    console.warn('[WARN]', message, detail ?? '');
    send('warn', message, detail);
  },
  error: (message, detail) => {
    console.error('[ERROR]', message, detail ?? '');
    send('error', message, detail);
  },
};
