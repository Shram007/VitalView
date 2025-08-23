import { useEffect, useState } from 'react'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'
import { getHealth } from './lib/api'
import type { HealthResponse } from './lib/types'
import { ThemeProvider } from './lib/theme'

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [online, setOnline] = useState<boolean>(false)

  useEffect(() => {
    let active = true
    getHealth()
      .then((h) => {
        if (!active) return
        setHealth(h)
        setOnline(h.status === 'ok')
      })
      .catch(() => {
        if (!active) return
        setOnline(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <ThemeProvider>
      <div className="app-shell">
        <Header apiOnline={online} version={health?.version} />
        <main className="container">
          <Dashboard />
        </main>
      </div>
    </ThemeProvider>
  )
}
