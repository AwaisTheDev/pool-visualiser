const KEY = 'pool-visualiser-generations';

export function getGenerationCount() {
  try {
    return parseInt(sessionStorage.getItem(KEY) || '0', 10);
  } catch {
    return 0;
  }
}

export function incrementGenerationCount() {
  try {
    const n = getGenerationCount() + 1;
    sessionStorage.setItem(KEY, String(n));
    return n;
  } catch {
    return 1;
  }
}

export function canGenerate(maxGenerations = 3) {
  return getGenerationCount() < maxGenerations;
}

export function resetGenerationCount() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
