export interface Visit { date: string; diagnosis: string; treatment: string; provider: string }
export interface Lab { test: string; result: string; normalRange: string; date: string }
export interface Medicine { name: string; dosage: string; frequency: string; prescribedDate: string }

export interface PatientRecord {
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
  medications: Medicine[]
  allergies: string[]
  pastVisits: Visit[]
  labResults: Lab[]
  chief_complaint?: string
}

/** The part of the chart a sentence was read from. Also the id of that section on the page. */
export type Source = 'details' | 'reason' | 'vitals' | 'medicines' | 'allergies' | 'labs' | 'visits'

export const SOURCE_NAMES: Record<Source, string> = {
  details: 'Details',
  reason: 'Reason for visit',
  vitals: 'Vitals',
  medicines: 'Medicines',
  allergies: 'Allergies',
  labs: 'Labs',
  visits: 'Past visits',
}

/** One sentence, the way it is shown, the way it is spoken, and where it came from. */
export interface Line { id: string; text: string; say: string; source?: Source }
