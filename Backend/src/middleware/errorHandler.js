// ─── Handler d'erreurs global ─────────────────────────────────
const errorHandler = (err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ${err.stack}`);

  // Erreurs de validation (express-validator)
  if (err.type === 'validation') {
    return res.status(422).json({ error: 'Données invalides', details: err.errors });
  }

  // Erreurs Supabase / PostgreSQL connues
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Ressource déjà existante (doublon)' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Référence vers une ressource inexistante' });
  }

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Erreur interne du serveur',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

// ─── 404 handler ──────────────────────────────────────────────
const notFound = (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} introuvable` });
};

module.exports = { errorHandler, notFound };
