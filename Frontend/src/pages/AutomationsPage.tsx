import { useState } from 'react'
import PageHeader from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Zap, Mail, Clock, FileSpreadsheet, Bell, ExternalLink } from 'lucide-react'

interface AutomationConfig {
  id: string
  icon: React.ReactNode
  title: string
  description: string
  trigger: string
  actions: string[]
  active: boolean
  runs: number
}

const defaultAutomations: AutomationConfig[] = [
  {
    id: 'new-lead',
    icon: <Mail size={18} />,
    title: 'Email nouveau lead',
    description: "Envoie automatiquement un email de bienvenue dès qu'un nouveau lead est créé.",
    trigger: 'Webhook POST /leads (création)',
    actions: ['Formatter les données du lead', 'Envoyer email via Gmail / SMTP'],
    active: true,
    runs: 128,
  },
  {
    id: 'inactive-client',
    icon: <Clock size={18} />,
    title: 'Rappel client inactif',
    description: 'Détecte les clients sans contact depuis 30 jours et envoie un email de relance personnalisé.',
    trigger: 'Schedule — tous les jours à 8h00',
    actions: ['GET /api/clients?status=Actif', 'Filtrer last_contact_at < 30 jours', 'Envoyer email de relance'],
    active: true,
    runs: 47,
  },
  {
    id: 'sheets-export',
    icon: <FileSpreadsheet size={18} />,
    title: 'Export Google Sheets',
    description: 'Exporte chaque nuit les transactions et clients vers une feuille Google Sheets.',
    trigger: 'Schedule — chaque nuit à 2h00',
    actions: ['GET /api/transactions', 'GET /api/clients', 'Append rows → Google Sheets'],
    active: false,
    runs: 0,
  },
  {
    id: 'deal-stuck',
    icon: <Bell size={18} />,
    title: 'Alerte deal bloqué',
    description: "Notifie par Slack si un deal reste dans la même étape depuis plus de 7 jours.",
    trigger: 'Schedule — tous les lundis à 9h00',
    actions: ['GET /api/deals', 'Filtrer updated_at < 7 jours', 'Envoyer notification Slack'],
    active: true,
    runs: 23,
  },
]

export default function AutomationsPage() {
  const [automations, setAutomations] = useState(defaultAutomations)

  const toggle = (id: string) => {
    setAutomations(prev => prev.map(a => a.id === id ? { ...a, active: !a.active } : a))
  }

  return (
    <div>
      <PageHeader
        title="Automations n8n"
        description="Connectez MerciCRM à n8n pour automatiser vos flux de travail."
        actions={
          <Button size="sm" variant="outline" asChild>
            <a href="https://n8n.io" target="_blank" rel="noreferrer">
              <ExternalLink size={13} className="mr-1" /> Ouvrir n8n
            </a>
          </Button>
        }
      />

      <div className="p-6 space-y-6">
        {/* Setup banner */}
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 flex items-start gap-3">
          <Zap size={16} className="text-primary mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium">Configuration du webhook</p>
            <p className="text-sm text-muted-foreground mt-1">
              URL de base pour vos workflows n8n :{' '}
              <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">
                https://votre-api.com/api
              </code>
              <br />
              Ajoutez l'en-tête <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">Authorization: Bearer &lt;token&gt;</code> sur chaque appel.
            </p>
          </div>
        </div>

        {/* Automation cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {automations.map((a) => (
            <div key={a.id} className="bg-card border border-border rounded-lg p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${a.active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                    {a.icon}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{a.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {a.active ? `${a.runs} déclenchements` : 'Inactif'}
                    </p>
                  </div>
                </div>
                {/* Toggle */}
                <button
                  onClick={() => toggle(a.id)}
                  className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0
                    ${a.active ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                >
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all
                    ${a.active ? 'left-5' : 'left-0.5'}`} />
                </button>
              </div>

              <p className="text-sm text-muted-foreground mb-4">{a.description}</p>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Workflow</p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 px-2 py-1 rounded-md">
                    ⚡ {a.trigger}
                  </span>
                </div>
                <div className="flex flex-col gap-1 mt-2">
                  {a.actions.map((action, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground w-4 text-right">{i + 1}.</span>
                      <span className="text-xs text-muted-foreground">{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
