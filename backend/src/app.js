import express from 'express';
import { corsMiddleware } from './middleware/cors.js';
import { errorHandler } from './middleware/errorHandler.js';
import uploadRouter from './routes/upload.js';
import generateRouter from './routes/generate.js';
import enquiryRouter from './routes/enquiry.js';

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/upload', uploadRouter);
app.use('/api/generate', generateRouter);
app.use('/api/enquiry', enquiryRouter);

app.use(errorHandler);

export default app;
