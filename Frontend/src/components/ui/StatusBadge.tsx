import { cn } from '@/lib/utils'

const variants: Record<string, string> = {
  // Leads
  Chaud:     'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  Froid:     'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
  Prospect:  'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  Converti:  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  // Clients
  Actif:     'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  Inactif:   'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
  VIP:       'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  // Deals
  Nouveau:      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  Qualifié:     'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Proposition:  'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  Négociation:  'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Gagné:        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  Perdu:        'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
  // Transactions
  'En cours':   'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Remboursé:    'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
  // Activities
  Planifié:  'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Terminé:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  Annulé:    'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
  Envoyé:    'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  Noté:      'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
}

interface BadgeProps {
  status: string
  className?: string
}

export default function StatusBadge({ status, className }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
      variants[status] ?? 'bg-zinc-100 text-zinc-600',
      className
    )}>
      {status}
    </span>
  )
}
