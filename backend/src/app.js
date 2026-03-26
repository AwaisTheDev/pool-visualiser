import express from 'express';
import cors from 'cors';
import uploadRouter from './routes/upload.js';
import maskRouter from './routes/mask.js';
import generateRouter from './routes/generate.js';
import enquiryRouter from './routes/enquiry.js';
import logRouter from './routes/log.js';
import { logger } from './utils/logger.js';

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

app.use('/api/upload', uploadRouter);
app.use('/api/mask', maskRouter);
app.use('/api/generate', generateRouter);
app.use('/api/enquiry', enquiryRouter);
app.use('/api/log', logRouter);

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

app.use((err, _req, res, _next) => {
  logger.error(err);
  res.status(500).json({ error: 'Something went wrong on our end. Please try again.' });
});

export default app;
