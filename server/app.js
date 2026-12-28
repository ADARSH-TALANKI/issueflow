import express from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import * as issues from './controllers/issues.js';
import { ApiError } from './services/issues.js';

const app = express();
app.disable('x-powered-by');
app.use('/api', express.json({ limit: '32kb' }));
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ connected });
});
app.route('/api/issues').get(issues.list).post(issues.create);
app.route('/api/issues/:id').get(issues.get).patch(issues.update).delete(issues.remove);
app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));

// Express 5 forwards rejected promises from async controllers.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ApiError) return res.status(error.status).json({ error: error.message });
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return res
      .status(400)
      .json({ error: [first.path.join('.'), first.message].filter(Boolean).join(': ') });
  }
  if (error.type === 'entity.parse.failed')
    return res.status(400).json({ error: 'Malformed JSON.' });
  if (error.type === 'entity.too.large')
    return res.status(413).json({ error: 'Request too large.' });
  if (error.name === 'VersionError' || error.code === 11000) {
    return res.status(409).json({ error: 'Write conflict. Refresh the board and retry.' });
  }
  console.error(error.name, req.method, req.path);
  res.status(500).json({ error: 'Database operation failed. Please try again.' });
});
export default app;
