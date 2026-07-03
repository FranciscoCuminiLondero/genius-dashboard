const BASE = 'http://localhost:3000/api'

export async function getLandings(params = {}) {
  const query = new URLSearchParams(params).toString()
  const res = await fetch(`${BASE}/landings${query ? '?' + query : ''}`)
  if (!res.ok) throw new Error(`Landing CRM: ${res.status}`)
  return res.json()
}

export async function getLeadsSummary() {
  const res = await fetch(`${BASE}/landings`)
  if (!res.ok) throw new Error(`Landing CRM: ${res.status}`)
  return res.json()
}

export async function getLandingLeads(id) {
  const res = await fetch(`${BASE}/landings/${id}/leads`)
  if (!res.ok) throw new Error(`Landing CRM: ${res.status}`)
  return res.json()
}
