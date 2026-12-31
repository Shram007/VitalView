import type { PatientRecord } from '../chart/types'
import { findChecks } from '../chart/checks'
import { visitReason } from '../chart/briefing'

export interface Patient { record: PatientRecord; checks: number; searchText: string }

/** The made-up charts, loaded as their own file so the page can draw first. */
export async function loadPatients(): Promise<Patient[]> {
  const { default: records } = (await import('../../../data/patients.json')) as { default: PatientRecord[] }
  return records.map((record) => ({
    record,
    checks: findChecks(record).length,
    searchText: [
      record.demographics.name,
      record.demographics.mrn,
      visitReason(record),
      ...record.pastVisits.map((visit) => visit.diagnosis),
      ...record.medications.map((medicine) => medicine.name),
    ].join(' ').toLowerCase(),
  }))
}

export function matches(patient: Patient, query: string): boolean {
  return query.toLowerCase().split(/\s+/).every((word) => patient.searchText.includes(word))
}
