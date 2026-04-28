import { useState } from 'react'
import { z } from 'zod'
import { formatCurrency, formatDate } from '@/lib/utils'
import PageHeader from '@/components/layout/PageHeader'
import DataTable from '@/components/ui/DataTable'
import StatusBadge from '@/components/ui/StatusBadge'
import Avatar from '@/components/ui/AvatarInitials'
import ResourceModal, { FieldDef } from '@/components/ui/ResourceModal'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Pencil } from 'lucide-react'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import {
  transactionsHooks, productsHooks, activitiesHooks,
  clientsHooks, leadsHooks
} from '@/hooks/useQueries'
import type { Transaction, Product, Activity, Client, Lead } from '@/types'

// ═══════════════════════════════════════════════════════════
//  TRANSACTIONS
// ═══════════════════════════════════════════════════════════

const txnSchema = z.object({
  label:     z.string().min(1, 'Libellé requis'),
  amount:    z.coerce.number().min(0),
  status:    z.enum(['En cours', 'Gagné', 'Perdu', 'Remboursé']),
  client_id: z.string().optional(),
  notes:     z.string().optional(),
})
type TxnForm = z.infer<typeof txnSchema>

export function TransactionsPage() {
  const [page, setPage]       = useState(1)
  const [search, setSearch]   = useState('')
  const [statusFilter, setSF] = useState('')
  const [modal, setModal]     = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)

  const { data, isLoading }   = transactionsHooks.useList({ page, limit: 15, search: search || undefined, status: statusFilter || undefined })
  const { data: clientsList } = clientsHooks.useList({ limit: 100 })
  const create                = transactionsHooks.useCreate()
  const update                = transactionsHooks.useUpdate()
  const remove                = transactionsHooks.useRemove()

  // Champs dynamiques : on injecte les clients comme options de select
  const clientOptions = (clientsList?.data ?? []).map((c: Client) => ({ value: c.id, label: c.full_name + (c.company ? ` (${c.company})` : '') }))

  const txnFields: FieldDef<TxnForm>[] = [
    { name: 'label',     label: 'Libellé',     span: 2 },
    { name: 'amount',    label: 'Montant (€)', type: 'number' },
    { name: 'status',    label: 'Statut',      type: 'select',
      options: ['En cours','Gagné','Perdu','Remboursé'].map(v => ({ value: v, label: v })) },
    ...(clientOptions.length > 0
      ? [{ name: 'client_id' as const, label: 'Client lié', type: 'select' as const,
          options: clientOptions, placeholder: 'Choisir un client…', span: 2 as const }]
      : []),
    { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
  ]

  const handleSubmit = async (d: TxnForm) => {
    if (editing) await update.mutateAsync({ id: editing.id, data: d })
    else         await create.mutateAsync(d)
  }

  const columns = [
    { key: 'reference', header: 'Référence', render: (t: Transaction) => (
      <span className="font-mono text-xs text-muted-foreground">{t.reference}</span>
    )},
    { key: 'label', header: 'Libellé', render: (t: Transaction) => (
      <span className="text-sm">{t.label ?? '—'}</span>
    )},
    // CLIENT : affiche le nom du client lié (ou "Sans client" si non lié)
    { key: 'client', header: 'Client', render: (t: Transaction) => (
      <div className="flex items-center gap-2">
        {t.clients?.full_name
          ? <><Avatar name={t.clients.full_name} size="sm" /><span className="text-sm">{t.clients.full_name}</span></>
          : <span className="text-sm text-muted-foreground italic">Non assigné</span>
        }
      </div>
    )},
    { key: 'amount', header: 'Montant', render: (t: Transaction) => (
      <span className="font-medium text-sm">{formatCurrency(t.amount)}</span>
    )},
    // STATUT : modifiable inline sans ouvrir le modal
    { key: 'status', header: 'Statut', render: (t: Transaction) => (
      <Select
        defaultValue={t.status}
        onValueChange={async (v) => {
          await update.mutateAsync({ id: t.id, data: { status: v as any, ...(v === 'Gagné' ? { paid_at: new Date().toISOString() } : {}) } })
        }}
      >
        <SelectTrigger className="h-7 w-32 text-xs border-0 bg-transparent p-0 focus:ring-0">
          <StatusBadge status={t.status} />
        </SelectTrigger>
        <SelectContent>
          {['En cours','Gagné','Perdu','Remboursé'].map(s => (
            <SelectItem key={s} value={s}><StatusBadge status={s} /></SelectItem>
          ))}
        </SelectContent>
      </Select>
    )},
    { key: 'created_at', header: 'Date', render: (t: Transaction) => (
      <span className="text-xs text-muted-foreground">{formatDate(t.created_at)}</span>
    )},
    { key: 'actions', header: '', className: 'w-20', render: (t: Transaction) => (
      <div className="flex items-center gap-1 justify-end">
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0"
          onClick={() => { setEditing(t); setModal(true) }}>
          <Pencil size={12} />
        </Button>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
          onClick={() => remove.mutate(t.id)}>
          <Trash2 size={13} />
        </Button>
      </div>
    )},
  ]

  return (
    <div>
      <PageHeader title="Transactions" description="Historique de toutes vos transactions."
        actions={<Button size="sm" onClick={() => { setEditing(null); setModal(true) }}><Plus size={14} className="mr-1" />Nouvelle</Button>}
      />
      <div className="p-6">
        <DataTable
          columns={columns} data={data?.data ?? []} total={data?.meta.total}
          page={page} pages={data?.meta.pages} isLoading={isLoading}
          onSearch={setSearch} onPageChange={setPage}
          filters={[{
            label: 'Statut',
            options: ['En cours','Gagné','Perdu','Remboursé'].map(v => ({ value: v, label: v })),
            onChange: setSF,
          }]}
          emptyMessage="Aucune transaction. Les transactions sont créées automatiquement quand un deal passe en Gagné, ou manuellement ici."
        />
      </div>
      <ResourceModal<TxnForm>
        open={modal} onClose={() => { setModal(false); setEditing(null) }}
        title={editing ? 'Modifier la transaction' : 'Nouvelle transaction'}
        schema={txnSchema} fields={txnFields}
        defaultValues={{ status: 'En cours', amount: 0 }}
        initialData={editing ? { ...editing, client_id: editing.client_id ?? undefined } : undefined}
        onSubmit={handleSubmit}
        isLoading={create.isPending || update.isPending}
      />
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
//  PRODUCTS
// ═══════════════════════════════════════════════════════════

const prodSchema = z.object({
  name:        z.string().min(1, 'Nom requis'),
  description: z.string().optional(),
  category:    z.enum(['Abonnement','Licence','Service','Physique','Autre']),
  price:       z.coerce.number().min(0),
  unit:        z.string().optional(),
  stock_label: z.string().optional(),
})
type ProdForm = z.infer<typeof prodSchema>

const prodFields: FieldDef<ProdForm>[] = [
  { name: 'name',        label: 'Nom du produit', span: 2 },
  { name: 'category',    label: 'Catégorie',      type: 'select',
    options: ['Abonnement','Licence','Service','Physique','Autre'].map(v => ({ value: v, label: v })) },
  { name: 'price',       label: 'Prix (€)',       type: 'number' },
  { name: 'unit',        label: 'Unité',          placeholder: 'mois, heure, unité…' },
  { name: 'stock_label', label: 'Stock',          placeholder: 'En stock, Sur commande…' },
  { name: 'description', label: 'Description',    type: 'textarea', span: 2 },
]

export function ProductsPage() {
  const [modal, setModal]   = useState(false)
  const [editing, setEdit]  = useState<Product | null>(null)
  const { data, isLoading } = productsHooks.useList({})
  const create              = productsHooks.useCreate()
  const update              = productsHooks.useUpdate()
  const remove              = productsHooks.useRemove()

  const columns = [
    { key: 'name', header: 'Produit', render: (p: Product) => (
      <div>
        <p className="text-sm font-medium">{p.name}</p>
        {p.description && <p className="text-xs text-muted-foreground line-clamp-1">{p.description}</p>}
      </div>
    )},
    { key: 'category', header: 'Catégorie', render: (p: Product) => (
      <span className="text-xs text-muted-foreground">{p.category}</span>
    )},
    { key: 'price', header: 'Prix', render: (p: Product) => (
      <span className="font-medium text-sm">{formatCurrency(p.price)}{p.unit ? ` / ${p.unit}` : ''}</span>
    )},
    { key: 'stock_label', header: 'Stock', render: (p: Product) => (
      <span className="text-sm text-emerald-600 dark:text-emerald-400">{p.stock_label}</span>
    )},
    { key: 'actions', header: '', className: 'w-24', render: (p: Product) => (
      <div className="flex gap-1 justify-end">
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => { setEdit(p); setModal(true) }}>Éditer</Button>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive" onClick={() => remove.mutate(p.id)}>
          <Trash2 size={13} />
        </Button>
      </div>
    )},
  ]

  return (
    <div>
      <PageHeader title="Produits" description="Catalogue de vos produits et services."
        actions={<Button size="sm" onClick={() => { setEdit(null); setModal(true) }}><Plus size={14} className="mr-1" />Nouveau produit</Button>}
      />
      <div className="p-6">
        <DataTable columns={columns} data={data?.data ?? []} total={data?.meta.total} isLoading={isLoading}
          emptyMessage="Aucun produit. Créez votre catalogue de produits ou services."
        />
      </div>
      <ResourceModal<ProdForm>
        open={modal} onClose={() => { setModal(false); setEdit(null) }}
        title={editing ? 'Modifier le produit' : 'Nouveau produit'}
        schema={prodSchema} fields={prodFields}
        defaultValues={{ category: 'Service', price: 0, unit: 'unité', stock_label: 'En stock' }}
        initialData={editing ?? undefined}
        onSubmit={async (d) => {
          if (editing) await update.mutateAsync({ id: editing.id, data: d })
          else await create.mutateAsync(d)
        }}
        isLoading={create.isPending || update.isPending}
      />
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
//  ACTIVITIES
// ═══════════════════════════════════════════════════════════

const actSchema = z.object({
  type:        z.enum(['Appel','Email','Réunion','Note','Tâche']),
  title:       z.string().min(1, 'Titre requis'),
  description: z.string().optional(),
  status:      z.enum(['Planifié','Terminé','Annulé','Envoyé','Noté']),
  client_id:   z.string().optional(),
  lead_id:     z.string().optional(),
})
type ActForm = z.infer<typeof actSchema>

const typeIcons: Record<string, string> = {
  Appel: '📞', Email: '📧', Réunion: '🤝', Note: '📝', Tâche: '✅'
}

export function ActivitiesPage() {
  const [modal, setModal]   = useState(false)
  const [page, setPage]     = useState(1)
  const { data, isLoading } = activitiesHooks.useList({ page, limit: 20 })
  const { data: clientsList } = clientsHooks.useList({ limit: 100 })
  const { data: leadsList }   = leadsHooks.useList({ limit: 100 })
  const create              = activitiesHooks.useCreate()
  const remove              = activitiesHooks.useRemove()

  const clientOptions = (clientsList?.data ?? []).map((c: Client) => ({ value: c.id, label: c.full_name + (c.company ? ` (${c.company})` : '') }))
  const leadOptions   = (leadsList?.data ?? []).map((l: Lead) => ({ value: l.id, label: l.full_name + (l.company ? ` (${l.company})` : '') }))

  const actFields: FieldDef<ActForm>[] = [
    { name: 'type',   label: 'Type',   type: 'select',
      options: ['Appel','Email','Réunion','Note','Tâche'].map(v => ({ value: v, label: v })) },
    { name: 'status', label: 'Statut', type: 'select',
      options: ['Planifié','Terminé','Annulé','Envoyé','Noté'].map(v => ({ value: v, label: v })) },
    { name: 'title',  label: 'Titre',  span: 2 },
    ...(clientOptions.length > 0
      ? [{ name: 'client_id' as const, label: 'Client concerné', type: 'select' as const, options: clientOptions, placeholder: 'Choisir un client…', span: 2 as const }]
      : []),
    ...(leadOptions.length > 0
      ? [{ name: 'lead_id' as const, label: 'Lead concerné', type: 'select' as const, options: leadOptions, placeholder: 'Choisir un lead…', span: 2 as const }]
      : []),
    { name: 'description', label: 'Description', type: 'textarea', span: 2 },
  ]

  const columns = [
    { key: 'type', header: 'Type', render: (a: Activity) => (
      <span className="text-sm">{typeIcons[a.type]} {a.type}</span>
    )},
    { key: 'title', header: 'Titre', render: (a: Activity) => (
      <span className="text-sm font-medium">{a.title}</span>
    )},
    // CONTACT : affiche le client ou lead lié — plus jamais vide si on le sélectionne
    { key: 'contact', header: 'Contact', render: (a: Activity) => {
      const name = a.clients?.full_name ?? a.leads?.full_name
      return name
        ? <div className="flex items-center gap-2"><Avatar name={name} size="sm" /><span className="text-sm">{name}</span></div>
        : <span className="text-sm text-muted-foreground italic">Non assigné</span>
    }},
    { key: 'status', header: 'Statut', render: (a: Activity) => <StatusBadge status={a.status} /> },
    { key: 'created_at', header: 'Date', render: (a: Activity) => (
      <span className="text-xs text-muted-foreground">{formatDate(a.created_at)}</span>
    )},
    { key: 'actions', header: '', className: 'w-16', render: (a: Activity) => (
      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => remove.mutate(a.id)}>
        <Trash2 size={13} />
      </Button>
    )},
  ]

  return (
    <div>
      <PageHeader title="Activités" description="Toutes vos interactions et tâches."
        actions={<Button size="sm" onClick={() => setModal(true)}><Plus size={14} className="mr-1" />Nouvelle activité</Button>}
      />
      <div className="p-6">
        <DataTable
          columns={columns} data={data?.data ?? []} total={data?.meta.total}
          page={page} pages={data?.meta.pages} isLoading={isLoading} onPageChange={setPage}
          emptyMessage="Aucune activité. Enregistrez vos appels, emails et réunions avec vos clients."
        />
      </div>
      <ResourceModal<ActForm>
        open={modal} onClose={() => setModal(false)}
        title="Nouvelle activité" schema={actSchema} fields={actFields}
        defaultValues={{ type: 'Note', status: 'Planifié' }}
        onSubmit={async (d) => { await create.mutateAsync(d) }}
        isLoading={create.isPending}
      />
    </div>
  )
}
