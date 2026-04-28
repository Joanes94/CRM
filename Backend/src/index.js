require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');

const routes                     = require('./routes/index');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

// ─── Sécurité ─────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: (process.env.ALLOWED_ORIGINS || '').split(','),
  credentials: true,
}));

// ─── Rate limiting ────────────────────────────────────────────
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 20,
  message: { error: 'Trop de tentatives, réessayez dans 15 minutes.' }
}));
app.use('/api', rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 120,
  message: { error: 'Limite de requêtes atteinte.' }
}));

// ─── Parsing ──────────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Logs ─────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// ─── Health check ─────────────────────────────────────────────
app.get('/health', (_, res) => res.json({
  status: 'ok',
  timestamp: new Date().toISOString(),
  env: process.env.NODE_ENV
}));

// ─── Routes API ───────────────────────────────────────────────
app.use('/api', routes);

// ─── Handlers 404 & erreurs ───────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Démarrage ────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀  MerciCRM API démarrée sur http://localhost:${PORT}`);
  console.log(`📦  Environnement : ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️   Supabase      : ${process.env.SUPABASE_URL}\n`);
});

module.exports = app;
