// ─── AUTH ────────────────────────────────────────────────────
export interface User {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'user' | 'manager'
  sexe?: 'Homme' | 'Femme' | 'Autre'
  phone?: string
  avatar_url?: string
  is_active: boolean
  last_login_at?: string
  created_at: string
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
}

export interface AuthResponse extends AuthTokens {
  user: User
}

// ─── PAGINATION ───────────────────────────────────────────────
export interface PaginatedResponse<T> {
  data: T[]
  meta: { total: number; page: number; limit: number; pages: number }
}

export interface ListParams {
  page?: number
  limit?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  [key: string]: string | number | undefined
}

// ─── LEADS ────────────────────────────────────────────────────
export type LeadStatus = 'Chaud' | 'Froid' | 'Prospect' | 'Converti'
export type LeadSource = 'Site web' | 'LinkedIn' | 'Référence' | 'Salon' | 'Instagram' | 'Autre'

export interface Lead {
  id: string
  user_id: string
  full_name: string
  company?: string
  email?: string
  phone?: string
  status: LeadStatus
  source: LeadSource
  notes?: string
  tags: string[]
  converted_at?: string
  created_at: string
  updated_at: string
}

// ─── CLIENTS ─────────────────────────────────────────────────
export type ClientStatus = 'Actif' | 'Inactif' | 'VIP'

export interface Client {
  id: string
  user_id: string
  lead_id?: string
  full_name: string
  company?: string
  email?: string
  phone?: string
  address?: string
  status: ClientStatus
  total_revenue: number
  notes?: string
  tags: string[]
  last_contact_at?: string
  created_at: string
  updated_at: string
}

// ─── DEALS ───────────────────────────────────────────────────
export type DealStage = 'Nouveau' | 'Qualifié' | 'Proposition' | 'Négociation' | 'Gagné' | 'Perdu'

export interface Deal {
  id: string
  user_id: string
  client_id?: string
  lead_id?: string
  title: string
  stage: DealStage
  amount: number
  probability: number
  expected_at?: string
  closed_at?: string
  notes?: string
  position: number
  clients?: { full_name: string; company?: string }
  created_at: string
  updated_at: string
}

// ─── TRANSACTIONS ─────────────────────────────────────────────
export type TxnStatus = 'En cours' | 'Gagné' | 'Perdu' | 'Remboursé'

export interface Transaction {
  id: string
  user_id: string
  client_id?: string
  deal_id?: string
  product_id?: string
  reference: string
  label?: string
  amount: number
  status: TxnStatus
  paid_at?: string
  notes?: string
  clients?: { full_name: string }
  products?: { name: string }
  created_at: string
  updated_at: string
}

// ─── PRODUCTS ─────────────────────────────────────────────────
export type ProductCategory = 'Abonnement' | 'Licence' | 'Service' | 'Physique' | 'Autre'

export interface Product {
  id: string
  user_id: string
  name: string
  description?: string
  category: ProductCategory
  price: number
  unit: string
  stock_label: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── ACTIVITIES ───────────────────────────────────────────────
export type ActivityType   = 'Appel' | 'Email' | 'Réunion' | 'Note' | 'Tâche'
export type ActivityStatus = 'Planifié' | 'Terminé' | 'Annulé' | 'Envoyé' | 'Noté'

export interface Activity {
  id: string
  user_id: string
  lead_id?: string
  client_id?: string
  deal_id?: string
  type: ActivityType
  title: string
  description?: string
  status: ActivityStatus
  due_at?: string
  done_at?: string
  clients?: { full_name: string }
  leads?: { full_name: string }
  created_at: string
  updated_at: string
}

// ─── DASHBOARD ────────────────────────────────────────────────
export interface DashboardStats {
  active_leads: number
  active_clients: number
  revenue_month: number
  pipeline_value: number
  open_deals: number
  recent_transactions: Transaction[]
  recent_activities: Activity[]
}
