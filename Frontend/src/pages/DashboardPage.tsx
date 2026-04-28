import { useDashboard, transactionsHooks, dealsHooks } from '@/hooks/useQueries'
import { formatCurrency, formatRelative } from '@/lib/utils'
import PageHeader from '@/components/layout/PageHeader'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import Avatar from '@/components/ui/AvatarInitials'
import { Users, UserCheck, TrendingUp, Layers, BarChart2, Activity } from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts'

const STAGE_COLORS: Record<string, string> = {
  Nouveau: '#94a3b8', Qualifié: '#60a5fa', Proposition: '#a78bfa',
  Négociation: '#fbbf24', Gagné: '#34d399', Perdu: '#f87171',
}

export default function DashboardPage() {
  const { data, isLoading }  = useDashboard()
  const { data: txnData }    = transactionsHooks.useList({ limit: 200, status: 'Gagné' } as any)
  const { data: dealsData }  = dealsHooks.useList({ limit: 200 })

  // ── Graphique CA : transactions Gagné groupées par mois (6 derniers mois) ──
  const salesData = (() => {
    const months: { month: string; label: string; value: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i)
      months.push({ month: d.toISOString().slice(0, 7), label: d.toLocaleDateString('fr-FR', { month: 'short' }), value: 0 })
    }
    for (const t of txnData?.data ?? []) {
      const m = (t.paid_at ?? t.created_at).slice(0, 7)
      const found = months.find(mo => mo.month === m)
      if (found) found.value += Number(t.amount)
    }
    return months.map(({ label, value }) => ({ month: label, value }))
  })()

  // ── Bar chart : nombre de deals par étape ──
  const stageData = (() => {
    const counts: Record<string, number> = {
      Nouveau: 0, Qualifié: 0, Proposition: 0, Négociation: 0, Gagné: 0, Perdu: 0,
    }
    for (const d of dealsData?.data ?? []) {
      if (d.stage in counts) counts[d.stage]++
    }
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([stage, value]) => ({ stage: stage === 'Négociation' ? 'Négo' : stage, fullStage: stage, value }))
  })()

  const EmptyChart = ({ msg }: { msg: string }) => (
    <div className="h-[200px] flex flex-col items-center justify-center gap-1 text-center">
      <p className="text-sm text-muted-foreground">{msg}</p>
    </div>
  )

  return (
    <div>
      <PageHeader title="Tableau de bord" description="Vue d'ensemble de votre activité commerciale." />
      <div className="p-6 space-y-6 animate-fade-in">

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Leads actifs" value={isLoading ? '…' : data?.active_leads ?? 0}
            icon={<Users size={14} />}
            colorClass="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400"
          />
          <StatCard label="Clients actifs" value={isLoading ? '…' : data?.active_clients ?? 0}
            icon={<UserCheck size={14} />}
            colorClass="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
          />
          {/*
            CA ce mois = total des transactions au statut "Gagné" dont la date est ce mois-ci.
            Reste à 0€ tant qu'aucune transaction n'est passée en "Gagné" ce mois.
          */}
          <StatCard label="CA encaissé ce mois" value={isLoading ? '…' : formatCurrency(data?.revenue_month ?? 0)}
            icon={<TrendingUp size={14} />}
            colorClass="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
          />
          {/*
            Pipeline ouvert = somme des montants de tous les deals
            qui sont encore en cours (pas Gagné, pas Perdu).
            = votre chiffre d'affaires potentiel encore à concrétiser.
          */}
          <StatCard label="Pipeline ouvert" value={isLoading ? '…' : formatCurrency(data?.pipeline_value ?? 0)}
            icon={<Layers size={14} />}
            colorClass="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* CA mensuel réel */}
          <div className="lg:col-span-2 bg-card border border-border rounded-lg p-5">
            <p className="text-sm font-medium flex items-center gap-2 mb-0.5">
              <BarChart2 size={15} className="text-muted-foreground" />
              CA encaissé — 6 derniers mois
            </p>
            <p className="text-xs text-muted-foreground mb-4 ml-5">
              Transactions au statut "Gagné" uniquement
            </p>
            {salesData.every(d => d.value === 0)
              ? <EmptyChart msg={'Aucune transaction "Gagné" encore.\nPassez un deal en Gagné pour voir vos données ici.'} />
              : (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={salesData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false}
                      tickFormatter={v => v === 0 ? '0' : `${(v / 1000).toFixed(0)}k€`} />
                    <Tooltip
                      formatter={(v: number) => [formatCurrency(v), 'CA encaissé']}
                      contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#cg)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
          </div>

          {/* Deals par étape — réel */}
          <div className="bg-card border border-border rounded-lg p-5">
            <p className="text-sm font-medium flex items-center gap-2 mb-0.5">
              <Layers size={15} className="text-muted-foreground" />
              Deals par étape
            </p>
            <p className="text-xs text-muted-foreground mb-4 ml-5">
              Nombre de deals dans chaque étape
            </p>
            {stageData.length === 0
              ? <EmptyChart msg="Aucun deal pour le moment.\nCréez votre premier deal dans le Pipeline." />
              : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={stageData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="stage" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v: number, _: any, p: any) => [`${v} deal${v > 1 ? 's' : ''}`, p.payload.fullStage]}
                      contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {stageData.map(entry => (
                        <Cell key={entry.fullStage} fill={STAGE_COLORS[entry.fullStage] ?? 'hsl(var(--primary))'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
          </div>
        </div>

        {/* Récents */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-card border border-border rounded-lg p-5">
            <p className="text-sm font-medium flex items-center gap-2 mb-4">
              <TrendingUp size={15} className="text-muted-foreground" />
              Transactions récentes
            </p>
            <div className="space-y-3">
              {isLoading
                ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex gap-3"><div className="w-7 h-7 rounded-full bg-muted animate-pulse" /><div className="flex-1 space-y-1"><div className="h-3 bg-muted rounded animate-pulse w-3/4" /><div className="h-3 bg-muted rounded animate-pulse w-1/2" /></div></div>)
                : (data?.recent_transactions ?? []).length === 0
                  ? <p className="text-sm text-muted-foreground text-center py-6">Aucune transaction pour le moment.</p>
                  : (data?.recent_transactions ?? []).map(t => (
                    <div key={t.id} className="flex items-center gap-3">
                      <Avatar name={t.clients?.full_name ?? '?'} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {t.clients?.full_name ?? <em className="text-muted-foreground font-normal">Sans client lié</em>}
                        </p>
                        <p className="text-xs text-muted-foreground">{t.label ?? t.reference}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-medium">{formatCurrency(t.amount)}</p>
                        <StatusBadge status={t.status} />
                      </div>
                    </div>
                  ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-5">
            <p className="text-sm font-medium flex items-center gap-2 mb-4">
              <Activity size={15} className="text-muted-foreground" />
              Activités récentes
            </p>
            <div className="space-y-3">
              {isLoading
                ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-4 bg-muted rounded animate-pulse" />)
                : (data?.recent_activities ?? []).length === 0
                  ? <p className="text-sm text-muted-foreground text-center py-6">Aucune activité pour le moment.</p>
                  : (data?.recent_activities ?? []).map(a => {
                      const contact = a.clients?.full_name ?? a.leads?.full_name
                      return (
                        <div key={a.id} className="flex items-start gap-3">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm">
                              {contact && <span className="font-medium">{contact} — </span>}
                              <span className="text-muted-foreground">{a.title}</span>
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">{formatRelative(a.created_at)}</p>
                          </div>
                          <StatusBadge status={a.status} />
                        </div>
                      )
                    })}
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
