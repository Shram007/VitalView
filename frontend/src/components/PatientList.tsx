import type { Patient } from '../lib/types'
import PatientCard from './PatientCard'

type Props = {
  patients: Patient[]
  emptyLabel?: string
}

export default function PatientList({ patients, emptyLabel = 'No patients found.' }: Props) {
  if (!patients.length) {
    return <div className="empty">{emptyLabel}</div>
  }
  return (
    <div className="grid">
      {patients.map((p) => (
        <PatientCard key={p.id} patient={p} />
      ))}
    </div>
  )
}
