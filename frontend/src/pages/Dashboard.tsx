import { useEffect, useState } from 'react'
import SearchBar from '../components/SearchBar'
import PatientList from '../components/PatientList'
import PatientDetailModal from '../components/PatientDetailModal'
import { loadLocalPatients, searchLocalPatients, loadRichPatientData, getRichPatientByMRN } from '../lib/api'
import type { Patient, RichPatient } from '../lib/types'

export default function Dashboard() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([])
  const [richPatients, setRichPatients] = useState<RichPatient[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  
  // Modal state
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedRichPatient, setSelectedRichPatient] = useState<RichPatient | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [recordsPerPage, setRecordsPerPage] = useState(10)

  useEffect(() => {
    setLoading(true)
    Promise.all([loadLocalPatients(), loadRichPatientData()])
      .then(([patientData, richData]) => {
        setPatients(patientData)
        setFilteredPatients(patientData)
        setRichPatients(richData)
        setCurrentPage(1) // Reset to first page when data loads
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(1)
  }, [filteredPatients])

  async function handleSearch(query: string) {
    setError(null)
    setLoading(true)
    try {
      if (!query.trim()) {
        setFilteredPatients(patients)
      } else {
        const results = await searchLocalPatients(query, patients)
        setFilteredPatients(results)
      }
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally {
      setLoading(false)
    }
  }

  // Handle patient card click
  const handlePatientClick = (patient: Patient) => {
    setSelectedPatient(patient)
    const richPatient = getRichPatientByMRN(richPatients, patient.id)
    setSelectedRichPatient(richPatient)
    setIsModalOpen(true)
  }

  // Handle modal close
  const handleModalClose = () => {
    setIsModalOpen(false)
    setSelectedPatient(null)
    setSelectedRichPatient(null)
  }

  // Calculate pagination
  const totalPages = Math.ceil(filteredPatients.length / recordsPerPage)
  const startIndex = (currentPage - 1) * recordsPerPage
  const endIndex = startIndex + recordsPerPage
  const currentPatients = filteredPatients.slice(startIndex, endIndex)

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Handle records per page change
  const handleRecordsPerPageChange = (newRecordsPerPage: number) => {
    setRecordsPerPage(newRecordsPerPage)
    setCurrentPage(1) // Reset to first page
  }

  return (
    <>
      <section className="panel">
        <SearchBar onSearch={handleSearch} />
        {loading ? (
          <div className="empty">Loading patient data…</div>
        ) : error ? (
          <div className="empty">Error: {error}</div>
        ) : (
          <>
            <div style={{ padding: '0 16px 8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ color: 'var(--muted)' }}>
                Showing {startIndex + 1}-{Math.min(endIndex, filteredPatients.length)} of {filteredPatients.length} patient{filteredPatients.length === 1 ? '' : 's'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--muted)' }}>Records per page:</span>
                <select 
                  value={recordsPerPage} 
                  onChange={(e) => handleRecordsPerPageChange(Number(e.target.value))}
                  style={{
                    background: 'var(--panel-2)',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '12px'
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            
            <PatientList 
              patients={currentPatients} 
              onPatientClick={handlePatientClick}
            />
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{ 
                padding: '16px', 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                gap: '8px',
                borderTop: '1px solid var(--border)'
              }}>
                <button
                  className="btn"
                  style={{ 
                    background: 'transparent', 
                    color: 'var(--text)', 
                    border: '1px solid var(--border)',
                    padding: '6px 12px',
                    fontSize: '12px'
                  }}
                  onClick={() => handlePageChange(1)}
                  disabled={currentPage === 1}
                >
                  First
                </button>
                
                <button
                  className="btn"
                  style={{ 
                    background: 'transparent', 
                    color: 'var(--text)', 
                    border: '1px solid var(--border)',
                    padding: '6px 12px',
                    fontSize: '12px'
                  }}
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                
                <span style={{ 
                  fontSize: '12px', 
                  color: 'var(--muted)',
                  padding: '0 12px'
                }}>
                  Page {currentPage} of {totalPages}
                </span>
                
                <button
                  className="btn"
                  style={{ 
                    background: 'transparent', 
                    color: 'var(--text)', 
                    border: '1px solid var(--border)',
                    padding: '6px 12px',
                    fontSize: '12px'
                  }}
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
                
                <button
                  className="btn"
                  style={{ 
                    background: 'transparent', 
                    color: 'var(--text)', 
                    border: '1px solid var(--border)',
                    padding: '6px 12px',
                    fontSize: '12px'
                  }}
                  onClick={() => handlePageChange(totalPages)}
                  disabled={currentPage === totalPages}
                >
                  Last
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Patient Detail Modal */}
      <PatientDetailModal
        patient={selectedPatient}
        richPatient={selectedRichPatient}
        isOpen={isModalOpen}
        onClose={handleModalClose}
      />
    </>
  )
}
