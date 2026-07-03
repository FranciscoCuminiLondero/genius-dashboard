const BASE = 'http://localhost:8080/api'

export async function getCampaigns(params = {}) {
  const query = new URLSearchParams(params).toString()
  const res = await fetch(`${BASE}/campaigns${query ? '?' + query : ''}`)
  if (!res.ok) throw new Error(`Budget Manager: ${res.status}`)
  return res.json()
}

export async function getBudgetSummary() {
  const res = await fetch(`${BASE}/campaigns/summary`)
  if (!res.ok) throw new Error(`Budget Manager: ${res.status}`)
  return res.json()
}

export async function getCampaignBudget(id) {
  const res = await fetch(`${BASE}/campaigns/${id}/budget`)
  if (!res.ok) throw new Error(`Budget Manager: ${res.status}`)
  return res.json()
}

export async function downloadReport(clientId = 'all') {
  const params = clientId !== 'all' ? `?clientId=${clientId}` : ''
  const response = await fetch(`${BASE}/reports/summary${params}`, {
    method: 'GET',
  })

  if (!response.ok) {
    throw new Error(`Error al generar el reporte (${response.status})`)
  }

  const blob = await response.blob()
  const contentDisposition = response.headers.get('Content-Disposition')
  const filenameMatch = contentDisposition?.match(/filename="?([^"]+)"?/)
  const filename = filenameMatch?.[1] ?? `reporte-${Date.now()}.pdf`

  return { blob, filename }
}
