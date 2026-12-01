/**
 * Backend REST API - Apotek Afhiat Farma
 * Express.js + SQLite (better-sqlite3). Menghubungkan UI React dengan basis data
 * lokal dan layanan AI Python (FastAPI/Flask) sesuai ai-data/HANDOFF_AI.md.
 *
 * Rujukan: docs/STRUCTURE.md, docs/ACCEPTANCE.md, database/HANDOFF_BUILDER.md,
 * ai-data/HANDOFF_AI.md.
 */

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const { initDatabase, closeDb } = require('./db');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const supplierRoutes = require('./routes/suppliers');
const stockRoutes = require('./routes/stock');
const historyRoutes = require('./routes/history');
const dashboardRoutes = require('./routes/dashboard');
const procurementRoutes = require('./routes/procurement');
const chatbotRoutes = require('./routes/chatbot');
const { requireAuth } = require('./middleware/auth');

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';

const app = express();

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN || true, credentials: true }));
app.use(express.json({ limit: '2mb' }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.' },
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'apotek-backend', time: new Date().toISOString() });
});

app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/products', requireAuth, productRoutes);
app.use('/api/suppliers', requireAuth, supplierRoutes);
app.use('/api/stock', requireAuth, stockRoutes);
app.use('/api/history', requireAuth, historyRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/procurement', requireAuth, procurementRoutes);
app.use('/api/chatbot', requireAuth, chatbotRoutes);

// Melayani hasil build frontend (frontend/dist/ atau dist/) bila tersedia — dipakai untuk mode produksi.
const FRONTEND_DIST = path.join(__dirname, '..', '..', 'frontend', 'dist');
const LOCAL_DIST = path.join(__dirname, '..', 'dist');
const DIST_DIR = fs.existsSync(FRONTEND_DIST) ? FRONTEND_DIST : LOCAL_DIST;
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[server-error]', err.message);
  const status = err.status || 500;
  res.status(status).json({ message: err.message || 'Terjadi kesalahan pada server.' });
});

async function start() {
  await initDatabase();
  app.listen(PORT, HOST, () => {
    console.log(`[apotek-backend] siap di http://${HOST}:${PORT}`);
    console.log(`[apotek-backend] AI API: ${process.env.AI_API_BASE_URL || 'http://127.0.0.1:8000'}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('[apotek-backend] gagal start:', err.message);
    process.exit(1);
  });
}

process.on('SIGINT', () => {
  closeDb();
  process.exit(0);
});

module.exports = { app, start };
