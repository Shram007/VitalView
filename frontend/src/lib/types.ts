export type Sex = 'M' | 'F' | 'X'

export interface HealthResponse {
  status: 'ok' | 'error' | string
  service: string
  version: string
}

export interface Patient {
  id: string
  name: string
  age: number
  sex: Sex
  conditions: string[]
  last_visit: string
  notes?: string
}

export interface SearchResponse {
  query: string
  results: Patient[]
}

export interface Recommendation {
  patient_id: string
  recommendations: string[]
}
