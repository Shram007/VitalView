import type { HealthResponse, Patient, SearchResponse, Recommendation } from './types'

const API_BASE = '/api'

// Simple typed GET helper with query params support
async function getJSON<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(path, window.location.origin)
  if (params) {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  }
  const res = await fetch(url.toString(), { method: 'GET' })
  if (!res.ok) {
    const text = await res.text().catch(() => `${res.status}`)
    throw new Error(`GET ${path} failed: ${res.status} ${text}`)
  }
  return res.json() as Promise<T>
}

// API surface used by the app
export const getHealth = () => getJSON<HealthResponse>(`${API_BASE}/health`)
export const getPatients = () => getJSON<Patient[]>(`${API_BASE}/patients`)
export const getPatientById = (id: string) => getJSON<Patient>(`${API_BASE}/patients/${encodeURIComponent(id)}`)
export const searchPatients = (query: string) => getJSON<SearchResponse>(`${API_BASE}/search`, { query })
export const getRecommendations = (patientId: string) => getJSON<Recommendation>(`${API_BASE}/recommendations`, { patient_id: patientId })

// Utilities
export function formatISODate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}
