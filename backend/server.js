import 'dotenv/config';
import app from './src/app.js';
import { env } from './src/config/env.js';
import { logger } from './src/utils/logger.js';

app.listen(env.port, () => {
  logger.info(`Pool Visualiser API running on port ${env.port}`);
});
