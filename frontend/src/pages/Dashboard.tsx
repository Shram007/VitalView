import { useEffect, useState } from 'react'
import SearchBar from '../components/SearchBar'
import PatientList from '../components/PatientList'
import { getPatients, searchPatients, getRecommendations } from '../lib/api'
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

  async function suggestForFirst() {
    try {
      const first = patients[0]
      if (!first) return alert('No patients to suggest for.')
      const rec = await getRecommendations(first.id)
      alert(`Recommendations for ${first.name}:\n\n- ${rec.recommendations.join('\n- ')}`)
    } catch (e: any) {
      alert(`Failed to fetch recommendations: ${e?.message || e}`)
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
          <div style={{ padding: '0 16px 8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ color: 'var(--muted)' }}>{patients.length} patient{patients.length === 1 ? '' : 's'}</div>
            <button className="btn" onClick={suggestForFirst} title="Demo of the recommendations GET endpoint">
              Demo: Recommendations for first patient
            </button>
          </div>
          <PatientList patients={patients} />
        </>
      )}
    </section>
  )
}
