import { useEffect, useMemo, useState } from 'react'
import Header from './components/Header'
import { getBackend, usesBackend, type Backend } from './lib/backend'
import { loadPatients, type Patient } from './lib/patients'
import { useOpenPatient } from './lib/route'
import { ThemeProvider } from './lib/theme'
import PatientPage from './pages/PatientPage'
import PatientsPage, { FIRST_LIST } from './pages/PatientsPage'

export default function App() {
  const [patients, setPatients] = useState<Patient[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [backend, setBackend] = useState<Backend | null>(null)
  const [list, setList] = useState(FIRST_LIST)
  const mrn = useOpenPatient()

  useEffect(() => {
    loadPatients().then(setPatients, () => setFailed(true))
    if (usesBackend) getBackend().then(setBackend, () => setBackend(null))
  }, [])

  const knownMedicines = useMemo(
    () => [...new Set((patients ?? []).flatMap(({ record }) => record.medications.map((medicine) => medicine.name)))],
    [patients],
  )
  const open = patients?.find(({ record }) => record.demographics.mrn === mrn)

  return (
    <ThemeProvider>
      <Header />
      <main className="container">
        {failed ? (
          <div className="empty">
            <p>The sample charts didn't load.</p>
            <button className="btn" onClick={() => window.location.reload()}>Try again</button>
          </div>
        ) : !patients ? (
          <p className="empty">Loading the sample charts…</p>
        ) : open ? (
          <PatientPage key={mrn} record={open.record} knownMedicines={knownMedicines} backend={backend} />
        ) : mrn ? (
          <div className="empty">
            <p>There's no patient with record number {mrn}.</p>
            <a className="btn" href="#/">See all patients</a>
          </div>
        ) : (
          <PatientsPage patients={patients} list={list} onChange={setList} />
        )}
      </main>
      <footer className="footer">
        Built by a team of five in August 2025. <a href="https://github.com/Shram007/VitalView">Code on GitHub</a>
      </footer>
    </ThemeProvider>
  )
}
