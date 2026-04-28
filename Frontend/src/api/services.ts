import api from './client'
import type {
  AuthResponse, User,
  Lead, Client, Deal, Transaction, Product, Activity,
  DashboardStats, PaginatedResponse, ListParams
} from '@/types'

// ─── AUTH ────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; password: string; full_name: string }) =>
    api.post<AuthResponse>('/auth/register', data).then(r => r.data),

  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', data).then(r => r.data),

  refresh: (refresh_token: string) =>
    api.post<{ access_token: string; refresh_token: string }>('/auth/refresh', { refresh_token }).then(r => r.data),

  logout: (refresh_token?: string) =>
    api.post('/auth/logout', { refresh_token }),

  me: () =>
    api.get<{ user: User }>('/auth/me').then(r => r.data.user),

  updateMe: (data: Partial<User>) =>
    api.patch<{ user: User }>('/auth/me', data).then(r => r.data.user),

  changePassword: (data: { current_password: string; new_password: string }) =>
    api.patch('/auth/password', data).then(r => r.data),
}

// ─── DASHBOARD ───────────────────────────────────────────────
export const dashboardApi = {
  stats: () =>
    api.get<{ data: DashboardStats }>('/dashboard/stats').then(r => r.data.data),
}

// ─── GENERIC CRUD FACTORY ────────────────────────────────────
const crudApi = <T>(resource: string) => ({
  list:   (params?: ListParams) =>
    api.get<PaginatedResponse<T>>(`/${resource}`, { params }).then(r => r.data),
  getOne: (id: string) =>
    api.get<{ data: T }>(`/${resource}/${id}`).then(r => r.data.data),
  create: (data: Partial<T>) =>
    api.post<{ data: T }>(`/${resource}`, data).then(r => r.data.data),
  update: (id: string, data: Partial<T>) =>
    api.patch<{ data: T }>(`/${resource}/${id}`, data).then(r => r.data.data),
  remove: (id: string) =>
    api.delete(`/${resource}/${id}`),
})

// ─── LEADS ────────────────────────────────────────────────────
export const leadsApi = {
  ...crudApi<Lead>('leads'),
  convert: (id: string) =>
    api.post<{ data: Client }>(`/leads/${id}/convert`).then(r => r.data.data),
}

// ─── CLIENTS ──────────────────────────────────────────────────
export const clientsApi = crudApi<Client>('clients')

// ─── DEALS ────────────────────────────────────────────────────
export const dealsApi = {
  ...crudApi<Deal>('deals'),
  move: (id: string, stage: string, position?: number) =>
    api.patch<{ data: Deal }>(`/deals/${id}/move`, { stage, position }).then(r => r.data.data),
}

// ─── TRANSACTIONS ─────────────────────────────────────────────
export const transactionsApi = crudApi<Transaction>('transactions')

// ─── PRODUCTS ─────────────────────────────────────────────────
export const productsApi = crudApi<Product>('products')

// ─── ACTIVITIES ───────────────────────────────────────────────
export const activitiesApi = crudApi<Activity>('activities')
