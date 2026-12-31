import type { Patient } from '../lib/patients'
import { patientLink } from '../lib/route'
import { visitReason } from '../chart/briefing'

export default function PatientCard({ patient: { record, checks } }: { patient: Patient }) {
  const { demographics, pastVisits } = record
  const conditions = [...new Set(pastVisits.map((visit) => visit.diagnosis))]
  return (
    <a className="patient-card" href={patientLink(demographics.mrn)}>
      <div className="patient-card-top">
        <div>
          <h2 className="patient-name">{demographics.name}</h2>
          <p className="patient-meta">{demographics.age}, {demographics.gender.toLowerCase()} <span className="mrn">{demographics.mrn}</span></p>
        </div>
        {checks > 0 && <span className="check-pill">{checks} to check</span>}
      </div>
      <p className="patient-reason">{visitReason(record)}</p>
      <div className="tags">
        {conditions.map((condition) => <span key={condition} className="tag">{condition}</span>)}
      </div>
    </a>
  )
}
