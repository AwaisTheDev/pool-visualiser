const KEY = 'pool-visualiser-session';

export function loadSession() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSession(data) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch (_) {}
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch (_) {}
}

export function updateSession(partial) {
  const current = loadSession() || {};
  saveSession({ ...current, ...partial });
}
