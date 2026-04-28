import { useState } from 'react'
import {
  DndContext, DragEndEvent, PointerSensor, useSensor, useSensors, closestCorners
} from '@dnd-kit/core'
import {
  SortableContext, useSortable, verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { dealsHooks, useMoveDeal } from '@/hooks/useQueries'
import { formatCurrency } from '@/lib/utils'
import PageHeader from '@/components/layout/PageHeader'
import StatusBadge from '@/components/ui/StatusBadge'
import ResourceModal, { FieldDef } from '@/components/ui/ResourceModal'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { z } from 'zod'
import type { Deal, DealStage } from '@/types'

const STAGES: DealStage[] = ['Nouveau', 'Qualifié', 'Proposition', 'Négociation', 'Gagné', 'Perdu']

const stageColors: Record<DealStage, string> = {
  Nouveau: 'bg-slate-400', Qualifié: 'bg-blue-400',
  Proposition: 'bg-violet-400', Négociation: 'bg-amber-400',
  Gagné: 'bg-emerald-400', Perdu: 'bg-rose-400',
}

const schema = z.object({
  title: z.string().min(2, 'Titre requis'),
  amount: z.coerce.number().min(0),
  probability: z.coerce.number().min(0).max(100),
  stage: z.enum(['Nouveau', 'Qualifié', 'Proposition', 'Négociation', 'Gagné', 'Perdu']),
  notes: z.string().optional(),
})
type FormData = z.infer<typeof schema>

const fields: FieldDef<FormData>[] = [
  { name: 'title', label: 'Titre du deal', span: 2, placeholder: 'Contrat annuel...' },
  { name: 'amount', label: 'Montant (€)', type: 'number' },
  { name: 'probability', label: 'Probabilité (%)', type: 'number' },
  { name: 'stage', label: 'Étape initiale', type: 'select',
    options: STAGES.map(v => ({ value: v, label: v })) },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
]

function DealCard({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: deal.id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      className={`bg-card border border-border rounded-lg p-3 cursor-grab active:cursor-grabbing
        hover:border-primary/40 transition-colors ${isDragging ? 'opacity-40' : ''}`}
    >
      <p className="text-sm font-medium mb-1 line-clamp-2">{deal.title}</p>
      {deal.clients && (
        <p className="text-xs text-muted-foreground mb-2">{deal.clients.full_name}</p>
      )}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
          {formatCurrency(deal.amount)}
        </span>
        <span className="text-xs text-muted-foreground">{deal.probability}%</span>
      </div>
    </div>
  )
}

function KanbanColumn({ stage, deals }: { stage: DealStage; deals: Deal[] }) {
  const total = deals.reduce((s, d) => s + d.amount, 0)
  return (
    <div className="flex-shrink-0 w-52 flex flex-col bg-muted/40 rounded-lg border border-border">
      <div className="p-3 border-b border-border">
        <div className="flex items-center gap-2 mb-1">
          <div className={`w-2 h-2 rounded-full ${stageColors[stage]}`} />
          <span className="text-sm font-medium">{stage}</span>
          <span className="ml-auto text-xs text-muted-foreground bg-background px-1.5 py-0.5 rounded-full">
            {deals.length}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{formatCurrency(total)}</p>
      </div>
      <SortableContext items={deals.map(d => d.id)} strategy={verticalListSortingStrategy}>
        <div className="p-2 flex flex-col gap-2 flex-1 min-h-24">
          {deals.map(deal => <DealCard key={deal.id} deal={deal} />)}
        </div>
      </SortableContext>
    </div>
  )
}

export default function PipelinePage() {
  const [modalOpen, setModal] = useState(false)
  const { data, isLoading }   = dealsHooks.useList({ limit: 100 })
  const create                = dealsHooks.useCreate()
  const moveDeal              = useMoveDeal()

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  const dealsByStage = (stage: DealStage) =>
    (data?.data ?? []).filter(d => d.stage === stage).sort((a, b) => a.position - b.position)

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const targetStage = STAGES.find(s => dealsByStage(s).some(d => d.id === over.id))
      ?? over.id as DealStage
    if (targetStage) {
      moveDeal.mutate({ id: String(active.id), stage: targetStage })
    }
  }

  const handleSubmit = async (formData: FormData) => {
    await create.mutateAsync(formData)
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Pipeline"
        description="Visualisez et déplacez vos opportunités par étape."
        actions={
          <Button size="sm" onClick={() => setModal(true)}>
            <Plus size={14} className="mr-1" />Nouveau deal
          </Button>
        }
      />

      <div className="flex-1 overflow-x-auto p-6">
        {isLoading ? (
          <div className="flex gap-4">
            {STAGES.map(s => (
              <div key={s} className="w-52 h-64 bg-muted rounded-lg animate-pulse flex-shrink-0" />
            ))}
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
            <div className="flex gap-4 min-w-max pb-4">
              {STAGES.map(stage => (
                <KanbanColumn key={stage} stage={stage} deals={dealsByStage(stage)} />
              ))}
            </div>
          </DndContext>
        )}
      </div>

      <ResourceModal<FormData>
        open={modalOpen}
        onClose={() => setModal(false)}
        title="Nouveau deal"
        schema={schema}
        fields={fields}
        defaultValues={{ stage: 'Nouveau', probability: 20, amount: 0 }}
        onSubmit={handleSubmit}
        isLoading={create.isPending}
      />
    </div>
  )
}
