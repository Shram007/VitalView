import type { Patient } from '../lib/types'
import PatientCard from './PatientCard'

type Props = {
  patients: Patient[]
  emptyLabel?: string
  onPatientClick: (patient: Patient) => void
}

export default function PatientList({ patients, emptyLabel = 'No patients found.', onPatientClick }: Props) {
  if (!patients.length) {
    return <div className="empty">{emptyLabel}</div>
  }
  return (
    <div className="grid">
      {patients.map((p) => (
        <PatientCard key={p.id} patient={p} onClick={() => onPatientClick(p)} />
      ))}
    </div>
  )
}
