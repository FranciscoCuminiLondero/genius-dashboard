import { useEffect, useMemo, useState } from 'react'
import { getBudgetSummary, downloadReport } from '../services/budgetManagerApi'
import { getLeadsSummary } from '../services/landingCrmApi'
import Toast from '../components/Toast'

export default function Dashboard() {
  const [budgetSummary, setBudgetSummary] = useState(null)
  const [leadsSummary, setLeadsSummary] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedClient, setSelectedClient] = useState('all')
  const [downloading, setDownloading] = useState(false)
  const [toast, setToast] = useState(null) // { message, type }

  useEffect(() => {
    Promise.all([getBudgetSummary(), getLeadsSummary()])
      .then(([budget, leads]) => {
        setBudgetSummary(budget)
        setLeadsSummary(leads)
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  // TODO GD-F05 (parte 2): cuando el endpoint de budget soporte filtrar por
  // cliente, mover esto a un segundo useEffect con getBudgetSummary(selectedClient)
  // y [selectedClient] como dependencia. Por ahora el presupuesto queda global
  // aunque se filtre por cliente.

  const clients = useMemo(() => {
    const unique = [...new Set(leadsSummary.map((l) => l.client).filter(Boolean))]
    return unique.sort()
  }, [leadsSummary])

  const filteredLandings = useMemo(() => {
    if (selectedClient === 'all') return leadsSummary
    return leadsSummary.filter((l) => l.client === selectedClient)
  }, [leadsSummary, selectedClient])

  const handleDownloadReport = async () => {
    setDownloading(true)
    try {
      const { blob, filename } = await downloadReport(selectedClient)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      setToast({ message: 'Reporte descargado correctamente', type: 'success' })
    } catch (err) {
      setToast({ message: `Error al generar el reporte: ${err.message}`, type: 'error' })
    } finally {
      setDownloading(false)
    }
  }

  if (loading) return <p className="state-msg">Cargando...</p>
  if (error) return <p className="state-msg error">Error al conectar con las APIs: {error.message}</p>

  const totalLeads = filteredLandings.reduce((sum, l) => sum + (l.leadCount ?? 0), 0)
  const activeLandings = filteredLandings.filter((l) => l.status === 'active').length
  const draftLandings = filteredLandings.filter((l) => l.status === 'draft').length

  return (
    <main className="page">
      <div className="client-filter">
        <h1>Dashboard</h1>

        <label htmlFor="client-select">Cliente:</label>
        <select
          id="client-select"
          value={selectedClient}
          onChange={(e) => setSelectedClient(e.target.value)}
        >
          <option value="all">Todos los clientes</option>
          {clients.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <div className="report-download">
          <button
            className="btn-download-report"
            onClick={handleDownloadReport}
            disabled={downloading}
          >
            {downloading ? 'Generando...' : 'Descargar reporte'}
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Campañas activas</div>
          <div className="kpi-value">{budgetSummary?.activeCampaigns ?? '—'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Presupuesto total</div>
          <div className="kpi-value">
            {budgetSummary?.totalBudget != null
              ? `$${budgetSummary.totalBudget.toLocaleString()}`
              : '—'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total gastado</div>
          <div className="kpi-value">
            {budgetSummary?.totalSpent != null
              ? `$${budgetSummary.totalSpent.toLocaleString()}`
              : '—'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Disponible</div>
          <div className="kpi-value">
            {budgetSummary?.totalAvailable != null
              ? `$${budgetSummary.totalAvailable.toLocaleString()}`
              : '—'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">% Consumido</div>
          <div className="kpi-value">
            {budgetSummary?.consumptionPercentage != null
              ? `${budgetSummary.consumptionPercentage}%`
              : '—'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total leads</div>
          <div className="kpi-value">{totalLeads}</div>
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </main>
  )
}