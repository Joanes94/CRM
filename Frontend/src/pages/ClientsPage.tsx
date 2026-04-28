import { useState } from 'react'
import { z } from 'zod'
import { clientsHooks } from '@/hooks/useQueries'
import { formatCurrency, formatRelative } from '@/lib/utils'
import PageHeader from '@/components/layout/PageHeader'
import DataTable from '@/components/ui/DataTable'
import StatusBadge from '@/components/ui/StatusBadge'
import Avatar from '@/components/ui/AvatarInitials'
import ResourceModal, { FieldDef } from '@/components/ui/ResourceModal'
import { Button } from '@/components/ui/button'
import { Plus, Trash2 } from 'lucide-react'
import type { Client } from '@/types'

const schema = z.object({
  full_name: z.string().min(2, 'Nom requis'),
  company:   z.string().optional(),
  email:     z.string().email('Email invalide').optional().or(z.literal('')),
  phone:     z.string().optional(),
  address:   z.string().optional(),
  status:    z.enum(['Actif', 'Inactif', 'VIP']),
  notes:     z.string().optional(),
})
type FormData = z.infer<typeof schema>

const fields: FieldDef<FormData>[] = [
  { name: 'full_name', label: 'Nom complet',   placeholder: 'Henri Garnier' },
  { name: 'company',   label: 'Entreprise',    placeholder: 'Garnier SARL' },
  { name: 'email',     label: 'Email',         type: 'email' },
  { name: 'phone',     label: 'Téléphone',     type: 'tel' },
  { name: 'address',   label: 'Adresse',       span: 2, placeholder: '12 rue du Commerce, Paris' },
  { name: 'status',    label: 'Statut',        type: 'select',
    options: ['Actif','Inactif','VIP'].map(v => ({ value: v, label: v })) },
  { name: 'notes',     label: 'Notes',         type: 'textarea', span: 2 },
]

export default function ClientsPage() {
  const [page, setPage]       = useState(1)
  const [search, setSearch]   = useState('')
  const [statusFilter, setStatus] = useState('')
  const [modalOpen, setModal] = useState(false)
  const [editing, setEditing] = useState<Client | null>(null)

  const params = { page, limit: 15, search: search || undefined, status: statusFilter || undefined }
  const { data, isLoading }   = clientsHooks.useList(params)
  const create                = clientsHooks.useCreate()
  const update                = clientsHooks.useUpdate()
  const remove                = clientsHooks.useRemove()

  const openCreate = () => { setEditing(null); setModal(true) }
  const openEdit   = (c: Client) => { setEditing(c); setModal(true) }

  const handleSubmit = async (formData: FormData) => {
    if (editing) await update.mutateAsync({ id: editing.id, data: formData })
    else         await create.mutateAsync(formData)
  }

  const columns = [
    { key: 'full_name', header: 'Client', render: (c: Client) => (
      <div className="flex items-center gap-3">
        <Avatar name={c.full_name} size="sm" />
        <div>
          <p className="font-medium text-sm">{c.full_name}</p>
          {c.company && <p className="text-xs text-muted-foreground">{c.company}</p>}
        </div>
      </div>
    )},
    { key: 'email', header: 'Email', render: (c: Client) => <span className="text-sm text-muted-foreground">{c.email ?? '—'}</span> },
    { key: 'phone', header: 'Téléphone', render: (c: Client) => <span className="text-sm text-muted-foreground">{c.phone ?? '—'}</span> },
    { key: 'total_revenue', header: 'CA total', render: (c: Client) => (
      <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(c.total_revenue)}</span>
    )},
    { key: 'status', header: 'Statut', render: (c: Client) => <StatusBadge status={c.status} /> },
    { key: 'last_contact_at', header: 'Dernier contact', render: (c: Client) => (
      <span className="text-xs text-muted-foreground">
        {c.last_contact_at ? formatRelative(c.last_contact_at) : 'Jamais'}
      </span>
    )},
    { key: 'actions', header: '', className: 'w-24', render: (c: Client) => (
      <div className="flex items-center gap-1 justify-end">
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => openEdit(c)}>Éditer</Button>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
          onClick={() => remove.mutate(c.id)}>
          <Trash2 size={13} />
        </Button>
      </div>
    )},
  ]

  return (
    <div>
      <PageHeader
        title="Clients"
        description="Tous vos clients et leur historique."
        actions={<Button size="sm" onClick={openCreate}><Plus size={14} className="mr-1" />Nouveau client</Button>}
      />
      <div className="p-6">
        <DataTable
          columns={columns}
          data={data?.data ?? []}
          total={data?.meta.total}
          page={page}
          pages={data?.meta.pages}
          isLoading={isLoading}
          onSearch={setSearch}
          onPageChange={setPage}
          filters={[{
            label: 'Statut',
            options: ['Actif','Inactif','VIP'].map(v => ({ value: v, label: v })),
            onChange: setStatus,
          }]}
          emptyMessage="Aucun client. Convertissez un lead pour commencer !"
        />
      </div>
      <ResourceModal<FormData>
        open={modalOpen}
        onClose={() => setModal(false)}
        title={editing ? 'Modifier le client' : 'Nouveau client'}
        schema={schema}
        fields={fields}
        defaultValues={{ status: 'Actif' }}
        initialData={editing ?? undefined}
        onSubmit={handleSubmit}
        isLoading={create.isPending || update.isPending}
      />
    </div>
  )
}
