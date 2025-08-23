import { useEffect, useState } from 'react'
import SearchBar from '../components/SearchBar'
import PatientList from '../components/PatientList'
import { getPatients, searchPatients } from '../lib/api'
import type { Patient } from '../lib/types'

export default function Dashboard() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    getPatients()
      .then((list) => setPatients(list))
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  async function handleSearch(query: string) {
    setError(null)
    setLoading(true)
    try {
      if (!query.trim()) {
        const all = await getPatients()
        setPatients(all)
      } else {
        const res = await searchPatients(query)
        setPatients(res.results)
      }
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally {
      setLoading(false)
    }
  }



  return (
    <section className="panel">
      <SearchBar onSearch={handleSearch} />
      {loading ? (
        <div className="empty">Loading…</div>
      ) : error ? (
        <div className="empty">Error: {error}</div>
      ) : (
        <>
          <div style={{ padding: '0 16px 8px 16px' }}>
            <div style={{ color: 'var(--muted)' }}>{patients.length} patient{patients.length === 1 ? '' : 's'}</div>
          </div>
          <PatientList patients={patients} />
        </>
      )}
    </section>
  )
}
