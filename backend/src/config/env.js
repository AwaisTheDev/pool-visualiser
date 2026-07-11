export const env = {
  port: Number(process.env.PORT) || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  appEnv: (process.env.APP_ENV || 'development').toLowerCase(),
  replicateToken: process.env.REPLICATE_API_TOKEN,
  sendgridKey: process.env.SENDGRID_API_KEY,
  sendgridFrom: process.env.SENDGRID_FROM || 'noreply@poolvisualiser.com',
  notificationEmail: process.env.NOTIFICATION_EMAIL,
  frontendOrigins: (process.env.FRONTEND_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  allowVercelPreviews: process.env.ALLOW_VERCEL_PREVIEWS === '1',
  generateResolution: process.env.GENERATE_OUTPUT_RESOLUTION || '1K',
};

export const isProduction = env.nodeEnv === 'production';
