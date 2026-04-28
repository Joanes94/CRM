const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const supabase = require('../db/supabase');

// ─── Helpers ──────────────────────────────────────────────────
const signAccess = (userId) =>
  jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });

const signRefresh = () => crypto.randomBytes(64).toString('hex');

// ─── POST /auth/register ──────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { email, password, full_name } = req.body;

    // Vérifier doublon
    const { data: existing } = await supabase
      .from('users').select('id').eq('email', email).maybeSingle();
    if (existing) return res.status(409).json({ error: 'Email déjà utilisé' });

    const password_hash = await bcrypt.hash(password, 12);

    const { data: user, error } = await supabase
      .from('users')
      .insert({ email, password_hash, full_name })
      .select('id, full_name, email, sexe, role, phone, created_at')
      .single();

    if (error) throw error;

    const accessToken  = signAccess(user.id);
    const refreshToken = signRefresh();
    const expiresAt    = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await supabase.from('refresh_tokens').insert({
      user_id: user.id, token: refreshToken, expires_at: expiresAt
    });

    res.status(201).json({ user, access_token: accessToken, refresh_token: refreshToken });
  } catch (err) { next(err); }
};

// ─── POST /auth/login ─────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { data: user } = await supabase
      .from('users')
      .select('id, full_name, email, sexe, role, phone, is_active, password_hash')
      .eq('email', email)
      .maybeSingle();

    if (!user) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    if (!user.is_active) return res.status(403).json({ error: 'Compte désactivé' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });

    // Mettre à jour last_login_at
    await supabase.from('users').update({ last_login_at: new Date() }).eq('id', user.id);

    const accessToken  = signAccess(user.id);
    const refreshToken = signRefresh();
    const expiresAt    = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await supabase.from('refresh_tokens').insert({
      user_id: user.id, token: refreshToken, expires_at: expiresAt
    });

    const { password_hash, ...safeUser } = user;
    res.json({ user: safeUser, access_token: accessToken, refresh_token: refreshToken });
  } catch (err) { next(err); }
};

// ─── POST /auth/refresh ───────────────────────────────────────
const refresh = async (req, res, next) => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) return res.status(400).json({ error: 'refresh_token requis' });

    const { data: tokenRow } = await supabase
      .from('refresh_tokens')
      .select('*, users(id,full_name, email, sexe, role, phone, is_active)')
      .eq('token', refresh_token)
      .eq('revoked', false)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (!tokenRow) return res.status(401).json({ error: 'Token de rafraîchissement invalide ou expiré' });

    const user = tokenRow.users;
    if (!user.is_active) return res.status(403).json({ error: 'Compte désactivé' });

    // Rotation du refresh token
    await supabase.from('refresh_tokens').update({ revoked: true }).eq('id', tokenRow.id);

    const newAccessToken  = signAccess(user.id);
    const newRefreshToken = signRefresh();
    const expiresAt       = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await supabase.from('refresh_tokens').insert({
      user_id: user.id, token: newRefreshToken, expires_at: expiresAt
    });

    res.json({ access_token: newAccessToken, refresh_token: newRefreshToken });
  } catch (err) { next(err); }
};

// ─── POST /auth/logout ────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    const { refresh_token } = req.body;
    if (refresh_token) {
      await supabase.from('refresh_tokens').update({ revoked: true }).eq('token', refresh_token);
    }
    res.json({ message: 'Déconnecté avec succès' });
  } catch (err) { next(err); }
};

// ─── GET /auth/me ─────────────────────────────────────────────
const me = async (req, res) => {
  const { password_hash, ...user } = req.user;
  res.json({ user: req.user });
};

// ─── PATCH /auth/me ───────────────────────────────────────────
const updateMe = async (req, res, next) => {
  try {
    const { full_name, avatar_url } = req.body;
    const updates = {};
    if (full_name)   updates.full_name  = full_name;
    if (avatar_url)  updates.avatar_url = avatar_url;

    const { data, error } = await supabase
      .from('users').update(updates).eq('id', req.user.id)
      .select('id, email, full_name, role, avatar_url').single();

    if (error) throw error;
    res.json({ user: data });
  } catch (err) { next(err); }
};

// ─── PATCH /auth/password ─────────────────────────────────────
const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;

    const { data: user } = await supabase
      .from('users').select('password_hash').eq('id', req.user.id).single();

    const valid = await bcrypt.compare(current_password, user.password_hash);
    if (!valid) return res.status(400).json({ error: 'Mot de passe actuel incorrect' });

    const password_hash = await bcrypt.hash(new_password, 12);
    await supabase.from('users').update({ password_hash }).eq('id', req.user.id);

    // Révoquer tous les refresh tokens
    await supabase.from('refresh_tokens').update({ revoked: true }).eq('user_id', req.user.id);

    res.json({ message: 'Mot de passe mis à jour. Veuillez vous reconnecter.' });
  } catch (err) { next(err); }
};

module.exports = { register, login, refresh, logout, me, updateMe, changePassword };
