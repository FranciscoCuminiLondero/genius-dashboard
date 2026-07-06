import { useEffect, useState } from 'react'
import { getBudgetSummary } from '../services/budgetManagerApi'
import { getLeadsSummary } from '../services/landingCrmApi'

function IconCampaigns() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M3 9h18" />
      <path d="M8 4v-1" />
      <path d="M16 4v-1" />
    </svg>
  )
}

function IconBudget() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10" />
      <path d="M9 9.5c0-1.4 1.3-2.5 3-2.5s3 1.1 3 2.3c0 3-6 1.4-6 4.2 0 1.4 1.3 2.5 3 2.5s3-1.1 3-2.5" />
    </svg>
  )
}

function IconSpent() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </svg>
  )
}

function IconLeads() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="9" cy="8" r="3" />
      <path d="M2 20c0-3.3 3-6 7-6s7 2.7 7 6" />
      <circle cx="18" cy="8" r="2.3" />
      <path d="M16.5 14.2c2.6.5 4.5 2.7 4.5 5.8" />
    </svg>
  )
}

function formatCurrency(value) {
  return value != null ? `$${value.toLocaleString('es-AR', { maximumFractionDigits: 0 })}` : '—'
}

function consumptionColor(pct) {
  if (pct == null) return 'neutral'
  if (pct >= 90) return 'danger'
  if (pct >= 70) return 'warning'
  return 'ok'
}

// Réplica de la fórmula de CampaignService.getGlobalBudgetSummary() en Java,
// para que los números coincidan al filtrar por cliente en el frontend.
function computeSummaryForClient(campaigns, client) {
  const scoped = client ? campaigns.filter(c => c.client === client) : campaigns
  const active = scoped.filter(c => c.status === 'active')

  const totalBudget = active.reduce((sum, c) => sum + c.budget, 0)
  const totalSpent = active.reduce((sum, c) => sum + c.spent, 0)
  const totalAvailable = totalBudget - totalSpent
  const consumptionPercentage = totalBudget > 0
    ? Math.round((totalSpent / totalBudget) * 10000) / 100
    : 0

  return {
    activeCampaigns: active.length,
    totalBudget,
    totalSpent,
    totalAvailable,
    consumptionPercentage,
  }
}

// Prefijo /api/budget resuelto por el proxy de Vite hacia localhost:8080
const REPORT_DOWNLOAD_URL = '/api/budget/api/reporting/download'

function buildReportUrl(client) {
  return client
    ? `${REPORT_DOWNLOAD_URL}?client=${encodeURIComponent(client)}`
    : REPORT_DOWNLOAD_URL
}

export default function Dashboard() {
  const [budgetSummary, setBudgetSummary] = useState(null)
  const [leadsSummary, setLeadsSummary]   = useState([])
  const [allCampaigns, setAllCampaigns]   = useState([])
  const [selectedClient, setSelectedClient] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    Promise.all([
      getBudgetSummary(),
      getLeadsSummary(),
      fetch('/api/budget/api/campaigns').then(r => r.json()),
    ])
      .then(([budget, leads, campaigns]) => {
        setBudgetSummary(budget)
        setLeadsSummary(leads)
        setAllCampaigns(campaigns)
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="state-msg">Cargando...</p>
  if (error)   return <p className="state-msg error">Error al conectar con las APIs: {error.message}</p>

  const clients = [...new Set(allCampaigns.map(c => c.client))].sort()

  // Sin cliente seleccionado: usamos el summary global que ya trae la API.
  // Con cliente seleccionado: lo recalculamos localmente (mismo criterio que el backend).
  const effectiveSummary = selectedClient
    ? computeSummaryForClient(allCampaigns, selectedClient)
    : budgetSummary

  const filteredLeads = selectedClient
    ? leadsSummary.filter(l => l.client === selectedClient)
    : leadsSummary
  const totalLeads = filteredLeads.reduce((sum, l) => sum + (l.leadCount ?? 0), 0)

  const pct = effectiveSummary?.consumptionPercentage ?? null
  const pctClass = consumptionColor(pct)

  return (
    <main className="page">
      <div className="page-header">
        <h1>Dashboard</h1>

        <div className="dashboard-toolbar">
          <select
            className="client-select"
            value={selectedClient}
            onChange={e => setSelectedClient(e.target.value)}
            aria-label="Filtrar por cliente"
          >
            <option value="">Todos los clientes</option>
            {clients.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <a
            className="btn-download"
            href={buildReportUrl(selectedClient)}
          >
            Descargar reporte Excel
          </a>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card kpi-card--campaigns">
          <div className="kpi-icon"><IconCampaigns /></div>
          <div className="kpi-body">
            <div className="kpi-label">Campañas activas</div>
            <div className="kpi-value">{effectiveSummary?.activeCampaigns ?? '—'}</div>
          </div>
        </div>

        <div className="kpi-card kpi-card--budget">
          <div className="kpi-icon"><IconBudget /></div>
          <div className="kpi-body">
            <div className="kpi-label">Presupuesto total</div>
            <div className="kpi-value">{formatCurrency(effectiveSummary?.totalBudget)}</div>
            <div className={`kpi-progress kpi-progress--${pctClass}`}>
              <div
                className="kpi-progress-fill"
                style={{ width: `${Math.min(pct ?? 0, 100)}%` }}
              />
            </div>
            <div className="kpi-subtext">
              {pct != null ? `${pct.toFixed(1)}% consumido` : 'Sin datos'}
            </div>
          </div>
        </div>

        <div className="kpi-card kpi-card--spent">
          <div className="kpi-icon"><IconSpent /></div>
          <div className="kpi-body">
            <div className="kpi-label">Total gastado</div>
            <div className="kpi-value">{formatCurrency(effectiveSummary?.totalSpent)}</div>
            <div className="kpi-subtext">
              Disponible: {formatCurrency(effectiveSummary?.totalAvailable)}
            </div>
          </div>
        </div>

        <div className="kpi-card kpi-card--leads">
          <div className="kpi-icon"><IconLeads /></div>
          <div className="kpi-body">
            <div className="kpi-label">Total leads</div>
            <div className="kpi-value">{totalLeads}</div>
          </div>
        </div>
      </div>
    </main>
  )
}