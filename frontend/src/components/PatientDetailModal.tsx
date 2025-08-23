import { useState } from 'react'
import type { Patient, RichPatient } from '../lib/types'
import { formatISODate } from '../lib/api'

interface PatientDetailModalProps {
  patient: Patient | null
  richPatient: RichPatient | null
  isOpen: boolean
  onClose: () => void
}

export default function PatientDetailModal({ patient, richPatient, isOpen, onClose }: PatientDetailModalProps) {
  const [audioUrl, setAudioUrl] = useState<string>('')
  
  // Mock checklist items (in a real app, this would come from the backend)
  const checklistItems = [
    { id: 1, text: 'Review patient history', completed: false },
    { id: 2, text: 'Check vital signs', completed: false },
    { id: 3, text: 'Review medications', completed: false },
    { id: 4, text: 'Assess allergies', completed: false },
    { id: 5, text: 'Schedule follow-up', completed: false },
    { id: 6, text: 'Update patient notes', completed: false },
    { id: 7, text: 'Order lab tests if needed', completed: false },
    { id: 8, text: 'Verify insurance information', completed: false }
  ]

  const [checklist, setChecklist] = useState(checklistItems)

  // Early return after all hooks are defined
  if (!isOpen || !patient) return null

  // Extract patient data
  const notes = patient.notes || ''
  const mrn = patient.id
  const phone = notes.includes('Phone:') ? notes.split('Phone:')[1]?.split('•')[0]?.trim() : ''

  const toggleChecklistItem = (id: number) => {
    setChecklist(prev => prev.map(item => 
      item.id === id ? { ...item, completed: !item.completed } : item
    ))
  }

  const handleAudioPlay = () => {
    // In a real app, this would fetch audio from the backend
    // For now, we'll use a placeholder
    setAudioUrl('https://www.soundjay.com/misc/sounds/bell-ringing-05.wav')
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{richPatient?.demographics.name || patient?.name}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body-split">
          {/* Left Side - Patient Information */}
          <div className="patient-info-section">
            <h3 className="section-title">Patient Information</h3>
            
            {richPatient && (
              <div className="info-content">
                {/* Demographics */}
                <div className="info-section">
                  <h4>Demographics</h4>
                  <div className="info-grid">
                    <div className="info-item">
                      <span className="info-label">MRN:</span>
                      <span className="info-value">{richPatient.demographics.mrn}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Age:</span>
                      <span className="info-value">{richPatient.demographics.age}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Gender:</span>
                      <span className="info-value">{richPatient.demographics.gender}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">DOB:</span>
                      <span className="info-value">{formatISODate(richPatient.demographics.dob)}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Phone:</span>
                      <span className="info-value">{richPatient.demographics.phone}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Address:</span>
                      <span className="info-value">{richPatient.demographics.address}</span>
                    </div>
                  </div>
                </div>

                {/* Chief Complaint */}
                {richPatient.chief_complaint && (
                  <div className="info-section">
                    <h4>Chief Complaint</h4>
                    <p className="chief-complaint">{richPatient.chief_complaint}</p>
                  </div>
                )}

                {/* Vitals */}
                <div className="info-section">
                  <h4>Vitals (Last updated: {formatISODate(richPatient.vitals.lastUpdated)})</h4>
                  <div className="vitals-grid">
                    <div className="vital-item">
                      <span className="vital-label">Blood Pressure:</span>
                      <span className="vital-value">{richPatient.vitals.bloodPressure}</span>
                    </div>
                    <div className="vital-item">
                      <span className="vital-label">Heart Rate:</span>
                      <span className="vital-value">{richPatient.vitals.heartRate} bpm</span>
                    </div>
                    <div className="vital-item">
                      <span className="vital-label">Temperature:</span>
                      <span className="vital-value">{richPatient.vitals.temperature}°F</span>
                    </div>
                    <div className="vital-item">
                      <span className="vital-label">Weight:</span>
                      <span className="vital-value">{richPatient.vitals.weight} lbs</span>
                    </div>
                    <div className="vital-item">
                      <span className="vital-label">Height:</span>
                      <span className="vital-value">{richPatient.vitals.height}"</span>
                    </div>
                  </div>
                </div>

                {/* Medications */}
                <div className="info-section">
                  <h4>Medications ({richPatient.medications.length})</h4>
                  <div className="medications-list">
                    {richPatient.medications.map((med, index) => (
                      <div key={index} className="medication-item">
                        <div className="med-name">{med.name}</div>
                        <div className="med-details">{med.dosage} • {med.frequency}</div>
                        <div className="med-date">Prescribed: {formatISODate(med.prescribedDate)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Allergies */}
                {richPatient.allergies.length > 0 && (
                  <div className="info-section">
                    <h4>Allergies ({richPatient.allergies.length})</h4>
                    <div className="allergies-list">
                      {richPatient.allergies.map((allergy, index) => (
                        <span key={index} className="allergy-badge">{allergy}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Past Visits */}
                <div className="info-section">
                  <h4>Past Visits ({richPatient.pastVisits.length})</h4>
                  <div className="visits-list">
                    {richPatient.pastVisits.map((visit, index) => (
                      <div key={index} className="visit-item">
                        <div className="visit-header">
                          <span className="visit-date">{formatISODate(visit.date)}</span>
                          <span className="visit-provider">{visit.provider}</span>
                        </div>
                        <div className="visit-diagnosis">{visit.diagnosis}</div>
                        <div className="visit-treatment">{visit.treatment}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Lab Results */}
                <div className="info-section">
                  <h4>Lab Results ({richPatient.labResults.length})</h4>
                  <div className="labs-list">
                    {richPatient.labResults.map((lab, index) => (
                      <div key={index} className="lab-item">
                        <div className="lab-header">
                          <span className="lab-test">{lab.test}</span>
                          <span className="lab-date">{formatISODate(lab.date)}</span>
                        </div>
                        <div className="lab-result">
                          <span className="lab-value">{lab.result}</span>
                          <span className="lab-range">(Normal: {lab.normalRange})</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Side - Checklist & Audio */}
          <div className="checklist-audio-section">
            <h3 className="section-title">Checklist & Audio</h3>
            
            <div className="checklist-container">
              <h4>Patient Care Checklist</h4>
              <div className="checklist-items">
                {checklist.map(item => (
                  <div key={item.id} className="checklist-item">
                    <input
                      type="checkbox"
                      id={`check-${item.id}`}
                      checked={item.completed}
                      onChange={() => toggleChecklistItem(item.id)}
                      className="checklist-checkbox"
                    />
                    <label 
                      htmlFor={`check-${item.id}`}
                      className={`checklist-label ${item.completed ? 'completed' : ''}`}
                    >
                      {item.text}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="audio-section">
              <h4>Voice Message</h4>
              <div className="audio-player">
                <button 
                  className="audio-play-btn"
                  onClick={handleAudioPlay}
                >
                  🎵 Play Voice Message
                </button>
                {audioUrl && (
                  <audio controls className="audio-element">
                    <source src={audioUrl} type="audio/wav" />
                    Your browser does not support the audio element.
                  </audio>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
