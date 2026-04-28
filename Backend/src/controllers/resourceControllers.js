const crudFactory = require('./crudFactory');
const supabase    = require('../db/supabase');

// ─── LEADS ────────────────────────────────────────────────────
const leadsCtrl = crudFactory('leads', {
  searchFields:   ['full_name', 'company', 'email'],
  filterFields:   ['status', 'source'],
  sortableFields: ['created_at', 'full_name', 'status'],
});

// Action spéciale : convertir un lead en client
leadsCtrl.convert = async (req, res, next) => {
  try {
    const { data: lead } = await supabase
      .from('leads').select('*').eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle();
    if (!lead) return res.status(404).json({ error: 'Lead introuvable' });
    if (lead.status === 'Converti') return res.status(409).json({ error: 'Lead déjà converti' });

    const { data: client, error } = await supabase
      .from('clients')
      .insert({
        user_id:   req.user.id,
        lead_id:   lead.id,
        full_name: lead.full_name,
        company:   lead.company,
        email:     lead.email,
        phone:     lead.phone,
        notes:     lead.notes,
        tags:      lead.tags,
      })
      .select()
      .single();
    if (error) throw error;

    await supabase.from('leads').update({
      status: 'Converti', converted_at: new Date()
    }).eq('id', lead.id);

    res.status(201).json({ data: client, message: 'Lead converti en client' });
  } catch (err) { next(err); }
};

// ─── CLIENTS ──────────────────────────────────────────────────
const clientsCtrl = crudFactory('clients', {
  defaultSelect:  '*, leads(source)',
  searchFields:   ['full_name', 'company', 'email'],
  filterFields:   ['status'],
  sortableFields: ['created_at', 'full_name', 'total_revenue', 'last_contact_at'],
});

// ─── DEALS (Pipeline) ─────────────────────────────────────────
const dealsCtrl = crudFactory('deals', {
  defaultSelect:  '*, clients(full_name, company)',
  searchFields:   ['title'],
  filterFields:   ['stage', 'client_id'],
  sortableFields: ['created_at', 'amount', 'expected_at', 'position'],
});

// Action spéciale : déplacer un deal dans le pipeline (drag & drop)
dealsCtrl.move = async (req, res, next) => {
  try {
    const { stage, position } = req.body;
    const validStages = ['Nouveau','Qualifié','Proposition','Négociation','Gagné','Perdu'];
    if (!validStages.includes(stage)) {
      return res.status(400).json({ error: 'Stage invalide' });
    }

    const updates = { stage, position };
    if (stage === 'Gagné' || stage === 'Perdu') updates.closed_at = new Date();

    const { data, error } = await supabase
      .from('deals').update(updates).eq('id', req.params.id).eq('user_id', req.user.id)
      .select('*, clients(full_name, company)').single();

    if (error) throw error;
    if (!data)  return res.status(404).json({ error: 'Deal introuvable' });

    // Si gagné, créer une transaction automatiquement
    if (stage === 'Gagné' && data.amount > 0) {
      await supabase.from('transactions').insert({
        user_id:   req.user.id,
        client_id: data.client_id,
        deal_id:   data.id,
        label:     data.title,
        amount:    data.amount,
        status:    'Gagné',
        paid_at:   new Date(),
      }).catch(console.error);
    }

    res.json({ data });
  } catch (err) { next(err); }
};

// ─── TRANSACTIONS ─────────────────────────────────────────────
const transactionsCtrl = crudFactory('transactions', {
  defaultSelect:  '*, clients(full_name), products(name)',
  searchFields:   ['reference', 'label'],
  filterFields:   ['status', 'client_id'],
  sortableFields: ['created_at', 'amount', 'paid_at'],
});

// ─── PRODUCTS ─────────────────────────────────────────────────
const productsCtrl = crudFactory('products', {
  searchFields:   ['name', 'description'],
  filterFields:   ['category', 'is_active'],
  sortableFields: ['created_at', 'name', 'price'],
});

// ─── ACTIVITIES ───────────────────────────────────────────────
const activitiesCtrl = crudFactory('activities', {
  defaultSelect:  '*, clients(full_name), leads(full_name)',
  searchFields:   ['title', 'description'],
  filterFields:   ['type', 'status', 'client_id', 'lead_id'],
  sortableFields: ['created_at', 'due_at'],
});

// ─── DASHBOARD STATS ──────────────────────────────────────────
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [leadsRes, clientsRes, revenueRes, pipelineRes, recentTxRes, recentActRes] =
      await Promise.all([
        supabase.from('leads').select('status', { count: 'exact', head: false })
          .eq('user_id', userId).neq('status', 'Converti'),

        supabase.from('clients').select('status', { count: 'exact', head: false })
          .eq('user_id', userId).eq('status', 'Actif'),

        supabase.from('transactions').select('amount, paid_at')
          .eq('user_id', userId).eq('status', 'Gagné')
          .gte('paid_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),

        supabase.from('deals').select('stage, amount')
          .eq('user_id', userId).not('stage', 'in', '("Gagné","Perdu")'),

        supabase.from('transactions')
          .select('reference, amount, status, paid_at, clients(full_name)')
          .eq('user_id', userId).order('created_at', { ascending: false }).limit(5),

        supabase.from('activities')
          .select('type, title, status, created_at, clients(full_name), leads(full_name)')
          .eq('user_id', userId).order('created_at', { ascending: false }).limit(5),
      ]);

    const revenue = (revenueRes.data || []).reduce((s, t) => s + Number(t.amount), 0);
    const pipeline = (pipelineRes.data || []).reduce((s, d) => s + Number(d.amount), 0);

    res.json({
      data: {
        active_leads:    leadsRes.count    || 0,
        active_clients:  clientsRes.count  || 0,
        revenue_month:   revenue,
        pipeline_value:  pipeline,
        open_deals:      pipelineRes.data?.length || 0,
        recent_transactions: recentTxRes.data  || [],
        recent_activities:   recentActRes.data || [],
      }
    });
  } catch (err) { next(err); }
};

module.exports = {
  leadsCtrl,
  clientsCtrl,
  dealsCtrl,
  transactionsCtrl,
  productsCtrl,
  activitiesCtrl,
  getDashboardStats,
};
