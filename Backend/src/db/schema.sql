-- ═══════════════════════════════════════════════════════════
--  MerciCRM — Schéma PostgreSQL complet (Supabase)
--  À exécuter dans l'éditeur SQL de votre projet Supabase
-- ═══════════════════════════════════════════════════════════

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── ENUM types ──────────────────────────────────────────────
CREATE TYPE lead_status   AS ENUM ('Chaud', 'Froid', 'Prospect', 'Converti');
CREATE TYPE lead_source   AS ENUM ('Site web', 'LinkedIn', 'Référence', 'Salon', 'Instagram', 'Autre');
CREATE TYPE client_status AS ENUM ('Actif', 'Inactif', 'VIP');
CREATE TYPE deal_stage    AS ENUM ('Nouveau', 'Qualifié', 'Proposition', 'Négociation', 'Gagné', 'Perdu');
CREATE TYPE txn_status    AS ENUM ('En cours', 'Gagné', 'Perdu', 'Remboursé');
CREATE TYPE activity_type AS ENUM ('Appel', 'Email', 'Réunion', 'Note', 'Tâche');
CREATE TYPE activity_status AS ENUM ('Planifié', 'Terminé', 'Annulé', 'Envoyé', 'Noté');
CREATE TYPE product_category AS ENUM ('Abonnement', 'Licence', 'Service', 'Physique', 'Autre');

-- ─── USERS ───────────────────────────────────────────────────
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name     TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  sexe          TEXT CHECK (sexe IN ('Homme', 'Femme', 'Autre')),
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user', 'manager')),
  avatar_url    TEXT,
  phone         TEXT,
  is_active     BOOLEAN DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─── LEADS ───────────────────────────────────────────────────
CREATE TABLE leads (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  full_name    TEXT NOT NULL,
  company      TEXT,
  email        TEXT,
  phone        TEXT,
  status       lead_status NOT NULL DEFAULT 'Prospect',
  source       lead_source NOT NULL DEFAULT 'Autre',
  notes        TEXT,
  tags         TEXT[] DEFAULT '{}',
  converted_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CLIENTS ─────────────────────────────────────────────────
CREATE TABLE clients (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  lead_id         UUID REFERENCES leads(id) ON DELETE SET NULL,
  full_name       TEXT NOT NULL,
  company         TEXT,
  email           TEXT,
  phone           TEXT,
  address         TEXT,
  status          client_status NOT NULL DEFAULT 'Actif',
  total_revenue   NUMERIC(12,2) DEFAULT 0,
  notes           TEXT,
  tags            TEXT[] DEFAULT '{}',
  last_contact_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── PRODUCTS ────────────────────────────────────────────────
CREATE TABLE products (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  name        TEXT NOT NULL,
  description TEXT,
  category    product_category NOT NULL DEFAULT 'Autre',
  price       NUMERIC(10,2) NOT NULL DEFAULT 0,
  unit        TEXT DEFAULT 'unité',
  stock_label TEXT DEFAULT 'En stock',
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── DEALS (Pipeline) ────────────────────────────────────────
CREATE TABLE deals (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  client_id    UUID REFERENCES clients(id) ON DELETE SET NULL,
  lead_id      UUID REFERENCES leads(id) ON DELETE SET NULL,
  title        TEXT NOT NULL,
  stage        deal_stage NOT NULL DEFAULT 'Nouveau',
  amount       NUMERIC(12,2) DEFAULT 0,
  probability  SMALLINT DEFAULT 20 CHECK (probability BETWEEN 0 AND 100),
  expected_at  DATE,
  closed_at    TIMESTAMPTZ,
  notes        TEXT,
  position     INTEGER DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TRANSACTIONS ─────────────────────────────────────────────
CREATE TABLE transactions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  client_id  UUID REFERENCES clients(id) ON DELETE SET NULL,
  deal_id    UUID REFERENCES deals(id) ON DELETE SET NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  reference  TEXT UNIQUE NOT NULL DEFAULT ('TRX-' || to_char(NOW(), 'YYYYMMDD') || '-' || substr(gen_random_uuid()::text, 1, 6)),
  label      TEXT,
  amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
  status     txn_status NOT NULL DEFAULT 'En cours',
  paid_at    TIMESTAMPTZ,
  notes      TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ACTIVITIES ───────────────────────────────────────────────
CREATE TABLE activities (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  lead_id     UUID REFERENCES leads(id) ON DELETE SET NULL,
  client_id   UUID REFERENCES clients(id) ON DELETE SET NULL,
  deal_id     UUID REFERENCES deals(id) ON DELETE SET NULL,
  type        activity_type NOT NULL DEFAULT 'Note',
  title       TEXT NOT NULL,
  description TEXT,
  status      activity_status NOT NULL DEFAULT 'Planifié',
  due_at      TIMESTAMPTZ,
  done_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── REFRESH TOKENS ───────────────────────────────────────────
CREATE TABLE refresh_tokens (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked    BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════
--  INDEXES pour performances
-- ═══════════════════════════════════════════════════════════
CREATE INDEX idx_leads_user        ON leads(user_id);
CREATE INDEX idx_leads_status      ON leads(status);
CREATE INDEX idx_clients_user      ON clients(user_id);
CREATE INDEX idx_clients_status    ON clients(status);
CREATE INDEX idx_deals_user        ON deals(user_id);
CREATE INDEX idx_deals_stage       ON deals(stage);
CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_activities_user   ON activities(user_id);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);

-- ═══════════════════════════════════════════════════════════
--  TRIGGER : updated_at automatique
-- ═══════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','leads','clients','products','deals','transactions','activities']
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t
    );
  END LOOP;
END $$;

-- ═══════════════════════════════════════════════════════════
--  VUE : stats dashboard
-- ═══════════════════════════════════════════════════════════
CREATE VIEW v_dashboard_stats AS
SELECT
  (SELECT COUNT(*) FROM leads  WHERE status != 'Converti')         AS active_leads,
  (SELECT COUNT(*) FROM clients WHERE status = 'Actif')            AS active_clients,
  (SELECT COALESCE(SUM(amount),0) FROM transactions
    WHERE status = 'Gagné'
    AND paid_at >= date_trunc('month', NOW()))                      AS revenue_this_month,
  (SELECT COALESCE(SUM(amount),0) FROM transactions
    WHERE status = 'Gagné'
    AND paid_at >= date_trunc('month', NOW()) - INTERVAL '1 month'
    AND paid_at <  date_trunc('month', NOW()))                      AS revenue_last_month,
  (SELECT COALESCE(SUM(amount),0) FROM deals
    WHERE stage NOT IN ('Gagné','Perdu'))                           AS pipeline_value,
  (SELECT COUNT(*) FROM deals WHERE stage NOT IN ('Gagné','Perdu')) AS open_deals;
