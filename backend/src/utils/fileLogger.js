import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.join(__dirname, '../../logs');
const LOG_FILE = path.join(LOG_DIR, 'debug.log');

const isEnabled = () => {
  if (process.env.DEBUG_LOG === '1' || process.env.DEBUG === '1') return true;
  if (process.env.NODE_ENV === 'production' && !process.env.DEBUG_LOG) return false;
  return true;
};

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function formatPayload(args) {
  return args.map((a) => {
    if (a instanceof Error) {
      return `${a.message}${a.stack ? '\n' + a.stack : ''}`;
    }
    if (typeof a === 'object') return JSON.stringify(a);
    return String(a);
  }).join(' ');
}

function write(level, ...args) {
  if (!isEnabled()) return;
  ensureLogDir();
  const ts = new Date().toISOString();
  const line = `[${ts}] [${level}] ${formatPayload(args)}\n`;
  try {
    fs.appendFileSync(LOG_FILE, line);
  } catch (err) {
    console.error('[fileLogger]', err.message);
  }
}

export const fileLogger = {
  debug: (...args) => write('DEBUG', ...args),
  info: (...args) => write('INFO', ...args),
  warn: (...args) => write('WARN', ...args),
  error: (...args) => write('ERROR', ...args),
  isEnabled: () => isEnabled(),
  getLogPath: () => LOG_FILE,
};
