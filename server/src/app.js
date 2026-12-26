require('./config/env');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const apiRoutes = require('./routes/api.routes');

const app = express();
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((origin) => origin.trim());
const originAllowed = (origin) => {
  if (!origin || allowedOrigins.includes(origin)) return true;
  if (allowedOrigins.some((allowed) => allowed.startsWith('*.'))) {
    try {
      const hostname = new URL(origin).hostname;
      return allowedOrigins.some((allowed) => allowed.startsWith('*.') && hostname.endsWith(allowed.slice(1)));
    }
    catch (_error) { return false; }
  }
  return false;
};
app.disable('x-powered-by');
app.use(cors({ origin(origin, callback) {
  if (originAllowed(origin)) return callback(null, true);
  return callback(new Error('Origin is not allowed by CORS.'));
} }));
app.use(express.json({ limit: '32kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: true, legacyHeaders: false }));
app.use('/api', apiRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  if (res.headersSent) return;
  res.status(error.status || 500).json({ error: error.status ? error.message : 'Internal server error.' });
});
module.exports = app;
