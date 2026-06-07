import express from 'express';
import cors from 'cors';
import { config, isDriveConfigured } from './config.js';
import './db.js';
import authRoutes from './routes/auth.js';
import mediaRoutes from './routes/media.js';
import adminRoutes from './routes/admin.js';

const app = express();

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow non-browser tools (no origin) and configured origins
      if (!origin || config.clientOrigins.includes(origin)) return cb(null, true);
      return cb(null, true); // be permissive; tighten in production if desired
    },
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'kvambassa-api',
    driveConfigured: isDriveConfigured(),
    time: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/admin', adminRoutes);

// Fallback error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`KV Ambassa API listening on http://localhost:${config.port}`);
  console.log(`Drive configured: ${isDriveConfigured() ? 'yes' : 'no (set DRIVE_ROOT_FOLDER_ID)'}`);
});
