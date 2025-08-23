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

// Rich patient data interface for modal display
export interface RichPatient {
  demographics: {
    name: string
    age: number
    gender: string
    mrn: string
    dob: string
    phone: string
    address: string
  }
  vitals: {
    bloodPressure: string
    heartRate: number
    temperature: number
    weight: number
    height: number
    lastUpdated: string
  }
  medications: Array<{
    name: string
    dosage: string
    frequency: string
    prescribedDate: string
  }>
  allergies: string[]
  pastVisits: Array<{
    date: string
    diagnosis: string
    treatment: string
    provider: string
  }>
  labResults: Array<{
    test: string
    result: string
    normalRange: string
    date: string
  }>
  chief_complaint?: string
}