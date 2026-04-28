import { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string | number
  trend?: number
  icon?: ReactNode
  colorClass?: string
}

export default function StatCard({ label, value, trend, icon, colorClass }: StatCardProps) {
  return (
    <div className="bg-card border border-border rounded-lg p-5">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
        {icon && <div className={cn('p-1.5 rounded-md', colorClass ?? 'bg-primary/10 text-primary')}>{icon}</div>}
      </div>
      <p className={cn('text-2xl font-semibold mt-2 tracking-tight', colorClass ? 'text-foreground' : 'text-foreground')}>
        {value}
      </p>
      {trend !== undefined && (
        <div className={cn('flex items-center gap-1 mt-1.5 text-xs', trend >= 0 ? 'text-emerald-600' : 'text-rose-500')}>
          {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          <span>{trend >= 0 ? '+' : ''}{trend}% vs mois dernier</span>
        </div>
      )}
    </div>
  )
}
