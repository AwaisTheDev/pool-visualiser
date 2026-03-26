import 'dotenv/config';
import app from './src/app.js';
import { fileLogger } from './src/utils/fileLogger.js';

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Pool Visualiser API running on http://localhost:${PORT}`);
  if (fileLogger.isEnabled()) {
    fileLogger.info('Server started', { port: PORT, logFile: fileLogger.getLogPath() });
  }
});
