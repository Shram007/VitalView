import type { HealthResponse, Patient, SearchResponse, Recommendation, RichPatient } from './types'

const API_BASE = '/api'

// Load patient data from local JSON file and transform to match existing interface
export async function loadLocalPatients(): Promise<Patient[]> {
  try {
    const response = await fetch('/data/us_patients_100.json')
    if (!response.ok) {
      throw new Error(`Failed to load patient data: ${response.status}`)
    }
    const rawData = await response.json()
    
    // Transform the rich data to match the existing Patient interface
    return rawData.map((patient: any, index: number) => ({
      id: patient.demographics.mrn || `MRN${String(index + 1).padStart(6, '0')}`,
      name: patient.demographics.name,
      age: patient.demographics.age,
      sex: patient.demographics.gender === 'Male' ? 'M' : patient.demographics.gender === 'Female' ? 'F' : 'X',
      conditions: patient.pastVisits?.map((visit: any) => visit.diagnosis) || [],
      last_visit: patient.pastVisits?.[0]?.date || patient.vitals?.lastUpdated || new Date().toISOString(),
      notes: `MRN: ${patient.demographics.mrn} • Phone: ${patient.demographics.phone}`
    }))
  } catch (error) {
    console.error('Error loading local patient data:', error)
    throw error
  }
}

// Load raw patient data for modal display
export async function loadRichPatientData(): Promise<RichPatient[]> {
  try {
    const response = await fetch('/data/us_patients_100.json')
    if (!response.ok) {
      throw new Error(`Failed to load patient data: ${response.status}`)
    }
    return await response.json()
  } catch (error) {
    console.error('Error loading rich patient data:', error)
    throw error
  }
}

// Get rich patient data by MRN
export function getRichPatientByMRN(patients: RichPatient[], mrn: string): RichPatient | null {
  return patients.find(p => p.demographics.mrn === mrn) || null
}

// Search patients in local data
export async function searchLocalPatients(query: string, patients: Patient[]): Promise<Patient[]> {
  if (!query.trim()) return patients
  
  const searchTerm = query.toLowerCase()
  return patients.filter(patient => 
    patient.name.toLowerCase().includes(searchTerm) ||
    patient.id.toLowerCase().includes(searchTerm) ||
    patient.conditions.some(condition => condition.toLowerCase().includes(searchTerm)) ||
    patient.notes?.toLowerCase().includes(searchTerm)
  )
}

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
