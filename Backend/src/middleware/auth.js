const jwt = require('jsonwebtoken');
const supabase = require('../db/supabase');

// ─── Vérifie le token JWT et attache req.user ─────────────────
const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token manquant ou mal formé' });
    }

    const token = header.split(' ')[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Vérifier que l'utilisateur existe toujours et est actif
    const { data: user, error } = await supabase
      .from('users')
      .select('id, full_name, email, sexe, role, phone, is_active')
      .eq('id', payload.sub)
      .single();

    if (error || !user) return res.status(401).json({ error: 'Utilisateur introuvable' });
    if (!user.is_active) return res.status(403).json({ error: 'Compte désactivé' });

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expiré', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Token invalide' });
  }
};

// ─── Restreint l'accès aux rôles spécifiés ───────────────────
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ error: 'Permissions insuffisantes' });
  }
  next();
};

module.exports = { authenticate, requireRole };
