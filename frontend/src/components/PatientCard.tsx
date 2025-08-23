import type { Patient } from '../lib/types'
import { formatISODate } from '../lib/api'

interface PatientCardProps {
  patient: Patient
  onClick: () => void
}

export default function PatientCard({ patient, onClick }: PatientCardProps) {
  // Extract MRN and phone from notes (without address)
  const notes = patient.notes || ''
  const mrn = patient.id
  const phone = notes.includes('Phone:') ? notes.split('Phone:')[1]?.split('•')[0]?.trim() : ''
  
  return (
    <div className="card patient-card-ultra-sleek" onClick={onClick}>
      <div className="card-header-sleek">
        <div className="header-content">
          <div className="patient-name-sleek">{patient.name}</div>
          <div className="patient-mrn">#{mrn}</div>
        </div>
        <div className="status-indicator">
          <div className="status-dot"></div>
        </div>
      </div>
      
      <div className="card-content-sleek">
        <div className="stats-row">
          <div className="stat-pill">
            <span className="stat-icon">👤</span>
            <span className="stat-text">{patient.age} • {patient.sex}</span>
          </div>
          <div className="stat-pill">
            <span className="stat-icon">📅</span>
            <span className="stat-text">{formatISODate(patient.last_visit)}</span>
          </div>
        </div>
        
        {patient.conditions.length > 0 && (
          <div className="conditions-minimal">
            {patient.conditions.slice(0, 2).map((condition, index) => (
              <span key={index} className="condition-tag">
                {condition}
              </span>
            ))}
            {patient.conditions.length > 2 && (
              <span className="condition-count">+{patient.conditions.length - 2}</span>
            )}
          </div>
        )}
        
        {phone && (
          <div className="contact-minimal">
            <span className="phone-text">{phone}</span>
          </div>
        )}
      </div>
    </div>
  )
}
