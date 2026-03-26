import { fileLogger } from './fileLogger.js';

function formatArgs(level, args) {
  const prefix = `[${level}]`;
  return [prefix, ...args];
}

function toFile(level, args) {
  try {
    fileLogger[level.toLowerCase()](...args);
  } catch (_) {}
}

export const logger = {
  debug: (...args) => {
    console.debug('[DEBUG]', ...args);
    toFile('debug', args);
  },
  info: (...args) => {
    console.log('[INFO]', ...args);
    toFile('info', args);
  },
  warn: (...args) => {
    console.warn('[WARN]', ...args);
    toFile('warn', args);
  },
  error: (...args) => {
    console.error('[ERROR]', ...args);
    toFile('error', args);
  },
};

export { fileLogger };
