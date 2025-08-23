import type { Patient } from '../lib/types'
import { formatISODate } from '../lib/api'

export default function PatientCard({ patient }: { patient: Patient }) {
  return (
    <div className="card">
      <h3>{patient.name}</h3>
      <div className="meta">
        ID: {patient.id} • Age: {patient.age} • Sex: {patient.sex} • Last visit: {formatISODate(patient.last_visit)}
      </div>
      <div className="badge-row" style={{ marginBottom: 8 }}>
        {patient.conditions.map((c) => (
          <span key={c} className="badge">{c}</span>
        ))}
      </div>
      {patient.notes ? <div style={{ fontSize: 13, color: 'var(--text)' }}>{patient.notes}</div> : null}
    </div>
  )
}
