const supabase = require('../db/supabase');

// ═══════════════════════════════════════════════════════════
//  Factory : génère les handlers CRUD pour une table Supabase
//  Usage : const ctrl = crudFactory('leads', { ... })
// ═══════════════════════════════════════════════════════════
const crudFactory = (table, {
  defaultSelect = '*',
  searchFields  = [],          // colonnes texte pour la recherche ilike
  filterFields  = [],          // colonnes acceptées en query param
  sortableFields = ['created_at'],
  onBeforeInsert = null,       // hook async(data, req) => data
  onAfterCreate  = null,       // hook async(record, req)
}) => {

  // ─── GET /:resource  (liste paginée + filtrée) ────────────
  const list = async (req, res, next) => {
    try {
      const {
        page = 1, limit = 20,
        search, sort = 'created_at', order = 'desc',
        ...filters
      } = req.query;

      const offset = (Number(page) - 1) * Number(limit);
      const col    = sortableFields.includes(sort) ? sort : 'created_at';
      const dir    = order === 'asc';

      let query = supabase
        .from(table)
        .select(defaultSelect, { count: 'exact' })
        .eq('user_id', req.user.id)
        .order(col, { ascending: dir })
        .range(offset, offset + Number(limit) - 1);

      // Recherche full-text simple
      if (search && searchFields.length) {
        const orClause = searchFields.map(f => `${f}.ilike.%${search}%`).join(',');
        query = query.or(orClause);
      }

      // Filtres dynamiques (eq)
      for (const [key, value] of Object.entries(filters)) {
        if (filterFields.includes(key) && value) {
          query = query.eq(key, value);
        }
      }

      const { data, error, count } = await query;
      if (error) throw error;

      res.json({
        data,
        meta: {
          total: count,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(count / Number(limit))
        }
      });
    } catch (err) { next(err); }
  };

  // ─── GET /:resource/:id ───────────────────────────────────
  const getOne = async (req, res, next) => {
    try {
      const { data, error } = await supabase
        .from(table)
        .select(defaultSelect)
        .eq('id', req.params.id)
        .eq('user_id', req.user.id)
        .maybeSingle();

      if (error) throw error;
      if (!data)  return res.status(404).json({ error: 'Ressource introuvable' });
      res.json({ data });
    } catch (err) { next(err); }
  };

  // ─── POST /:resource ──────────────────────────────────────
  const create = async (req, res, next) => {
    try {
      let body = { ...req.body, user_id: req.user.id };
      if (onBeforeInsert) body = await onBeforeInsert(body, req);

      const { data, error } = await supabase
        .from(table)
        .insert(body)
        .select(defaultSelect)
        .single();

      if (error) throw error;
      if (onAfterCreate) await onAfterCreate(data, req).catch(console.error);

      res.status(201).json({ data });
    } catch (err) { next(err); }
  };

  // ─── PATCH /:resource/:id ─────────────────────────────────
  const update = async (req, res, next) => {
    try {
      // Vérifier ownership
      const { data: existing } = await supabase
        .from(table).select('id').eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Ressource introuvable' });

      const { data, error } = await supabase
        .from(table)
        .update(req.body)
        .eq('id', req.params.id)
        .select(defaultSelect)
        .single();

      if (error) throw error;
      res.json({ data });
    } catch (err) { next(err); }
  };

  // ─── DELETE /:resource/:id ────────────────────────────────
  const remove = async (req, res, next) => {
    try {
      const { data: existing } = await supabase
        .from(table).select('id').eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Ressource introuvable' });

      const { error } = await supabase.from(table).delete().eq('id', req.params.id);
      if (error) throw error;

      res.status(204).send();
    } catch (err) { next(err); }
  };

  return { list, getOne, create, update, remove };
};

module.exports = crudFactory;
