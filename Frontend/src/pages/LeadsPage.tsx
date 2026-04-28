import { useState } from 'react'
import { z } from 'zod'
import { leadsHooks, useConvertLead } from '@/hooks/useQueries'
import { formatRelative } from '@/lib/utils'
import PageHeader from '@/components/layout/PageHeader'
import DataTable from '@/components/ui/DataTable'
import StatusBadge from '@/components/ui/StatusBadge'
import Avatar from '@/components/ui/AvatarInitials'
import ResourceModal, { FieldDef } from '@/components/ui/ResourceModal'
import { Button } from '@/components/ui/button'
import { Plus, ArrowRight, Trash2 } from 'lucide-react'
import type { Lead } from '@/types'

const schema = z.object({
  full_name: z.string().min(2, 'Nom requis'),
  company:   z.string().optional(),
  email:     z.string().email('Email invalide').optional().or(z.literal('')),
  phone:     z.string().optional(),
  status:    z.enum(['Chaud', 'Froid', 'Prospect']),
  source:    z.enum(['Site web', 'LinkedIn', 'Référence', 'Salon', 'Instagram', 'Autre']),
  notes:     z.string().optional(),
})
type FormData = z.infer<typeof schema>

const fields: FieldDef<FormData>[] = [
  { name: 'full_name', label: 'Nom complet',  placeholder: 'Sophie Martin' },
  { name: 'company',   label: 'Entreprise',   placeholder: 'Boutique X' },
  { name: 'email',     label: 'Email',        type: 'email', placeholder: 'contact@email.fr' },
  { name: 'phone',     label: 'Téléphone',    type: 'tel',   placeholder: '+33 6 12 34 56 78' },
  { name: 'status',    label: 'Statut',       type: 'select',
    options: ['Chaud','Froid','Prospect'].map(v => ({ value: v, label: v })) },
  { name: 'source',    label: 'Source',       type: 'select',
    options: ['Site web','LinkedIn','Référence','Salon','Instagram','Autre'].map(v => ({ value: v, label: v })) },
  { name: 'notes',     label: 'Notes',        type: 'textarea', span: 2, placeholder: 'Informations complémentaires…' },
]

export default function LeadsPage() {
  const [page, setPage]         = useState(1)
  const [search, setSearch]     = useState('')
  const [statusFilter, setStatus] = useState<string>('')
  const [modalOpen, setModal]   = useState(false)
  const [editing, setEditing]   = useState<Lead | null>(null)

  const params = { page, limit: 15, search: search || undefined, status: statusFilter || undefined }
  const { data, isLoading }     = leadsHooks.useList(params)
  const create                  = leadsHooks.useCreate()
  const update                  = leadsHooks.useUpdate()
  const remove                  = leadsHooks.useRemove()
  const convert                 = useConvertLead()

  const openCreate = () => { setEditing(null); setModal(true) }
  const openEdit   = (l: Lead) => { setEditing(l); setModal(true) }

  const handleSubmit = async (formData: FormData) => {
    if (editing) await update.mutateAsync({ id: editing.id, data: formData })
    else         await create.mutateAsync(formData)
  }

  const columns = [
    { key: 'full_name', header: 'Lead', render: (l: Lead) => (
      <div className="flex items-center gap-3">
        <Avatar name={l.full_name} size="sm" />
        <div>
          <p className="font-medium text-sm">{l.full_name}</p>
          {l.company && <p className="text-xs text-muted-foreground">{l.company}</p>}
        </div>
      </div>
    )},
    { key: 'email',  header: 'Email',  render: (l: Lead) => <span className="text-muted-foreground text-sm">{l.email ?? '—'}</span> },
    { key: 'status', header: 'Statut', render: (l: Lead) => <StatusBadge status={l.status} /> },
    { key: 'source', header: 'Source', render: (l: Lead) => <span className="text-sm text-muted-foreground">{l.source}</span> },
    { key: 'created_at', header: 'Créé', render: (l: Lead) => <span className="text-xs text-muted-foreground">{formatRelative(l.created_at)}</span> },
    { key: 'actions', header: '', className: 'w-32', render: (l: Lead) => (
      <div className="flex items-center gap-1 justify-end">
        {l.status !== 'Converti' && (
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs"
            onClick={() => convert.mutate(l.id)} title="Convertir en client">
            <ArrowRight size={13} className="mr-1" /> Convertir
          </Button>
        )}
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => openEdit(l)}>Éditer</Button>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
          onClick={() => remove.mutate(l.id)}>
          <Trash2 size={13} />
        </Button>
      </div>
    )},
  ]

  return (
    <div>
      <PageHeader
        title="Leads"
        description="Gérez vos prospects et convertissez-les en clients."
        actions={<Button size="sm" onClick={openCreate}><Plus size={14} className="mr-1" />Nouveau lead</Button>}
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
            options: ['Chaud','Froid','Prospect','Converti'].map(v => ({ value: v, label: v })),
            onChange: setStatus,
          }]}
          emptyMessage="Aucun lead trouvé. Créez votre premier lead !"
        />
      </div>

      <ResourceModal<FormData>
        open={modalOpen}
        onClose={() => setModal(false)}
        title={editing ? 'Modifier le lead' : 'Nouveau lead'}
        schema={schema}
        fields={fields}
        defaultValues={{ status: 'Prospect', source: 'Autre' }}
        initialData={editing ?? undefined}
        onSubmit={handleSubmit}
        isLoading={create.isPending || update.isPending}
      />
    </div>
  )
}
