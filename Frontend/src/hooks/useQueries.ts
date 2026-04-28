import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  dashboardApi, leadsApi, clientsApi, dealsApi,
  transactionsApi, productsApi, activitiesApi, authApi
} from '@/api/services'
import type { ListParams } from '@/types'

// ─── Keys ────────────────────────────────────────────────────
export const QK = {
  dashboard: ['dashboard'],
  leads:        (p?: ListParams) => ['leads', p],
  lead:         (id: string)     => ['leads', id],
  clients:      (p?: ListParams) => ['clients', p],
  client:       (id: string)     => ['clients', id],
  deals:        (p?: ListParams) => ['deals', p],
  deal:         (id: string)     => ['deals', id],
  transactions: (p?: ListParams) => ['transactions', p],
  products:     (p?: ListParams) => ['products', p],
  activities:   (p?: ListParams) => ['activities', p],
  me:           ['me'],
}

// ─── Dashboard ───────────────────────────────────────────────
export const useDashboard = () =>
  useQuery({ queryKey: QK.dashboard, queryFn: dashboardApi.stats })

// ─── Auth / Me ────────────────────────────────────────────────
export const useMe = () =>
  useQuery({ queryKey: QK.me, queryFn: authApi.me })

export const useUpdateMe = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.me }),
  })
}

// ─── Generic list + CRUD hooks factory ───────────────────────
function makeHooks<T>(
  key: (p?: ListParams) => unknown[],
  itemKey: (id: string) => unknown[],
  api: { list: (p?: ListParams) => Promise<any>; getOne: (id: string) => Promise<T>; create: (d: Partial<T>) => Promise<T>; update: (id: string, d: Partial<T>) => Promise<T>; remove: (id: string) => Promise<any> },
  resource: string
) {
  const useList = (params?: ListParams) =>
    useQuery({ queryKey: key(params), queryFn: () => api.list(params) })

  const useOne = (id: string) =>
    useQuery({ queryKey: itemKey(id), queryFn: () => api.getOne(id), enabled: !!id })

  const useCreate = () => {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: api.create,
      onSuccess: () => qc.invalidateQueries({ queryKey: [resource] }),
    })
  }

  const useUpdate = () => {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: ({ id, data }: { id: string; data: Partial<T> }) => api.update(id, data),
      onSuccess: () => qc.invalidateQueries({ queryKey: [resource] }),
    })
  }

  const useRemove = () => {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: api.remove,
      onSuccess: () => qc.invalidateQueries({ queryKey: [resource] }),
    })
  }

  return { useList, useOne, useCreate, useUpdate, useRemove }
}

export const leadsHooks        = makeHooks(QK.leads, QK.lead, leadsApi, 'leads')
export const clientsHooks      = makeHooks(QK.clients, QK.client, clientsApi, 'clients')
export const dealsHooks        = makeHooks(QK.deals, QK.deal, dealsApi, 'deals')
export const transactionsHooks = makeHooks(QK.transactions, () => ['transactions'], transactionsApi, 'transactions')
export const productsHooks     = makeHooks(QK.products, () => ['products'], productsApi, 'products')
export const activitiesHooks   = makeHooks(QK.activities, () => ['activities'], activitiesApi, 'activities')

// ─── Special: convert lead ────────────────────────────────────
export const useConvertLead = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: leadsApi.convert,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] })
      qc.invalidateQueries({ queryKey: ['clients'] })
    },
  })
}

// ─── Special: move deal ───────────────────────────────────────
export const useMoveDeal = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stage, position }: { id: string; stage: string; position?: number }) =>
      dealsApi.move(id, stage, position),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deals'] })
      qc.invalidateQueries({ queryKey: ['transactions'] })
    },
  })
}
