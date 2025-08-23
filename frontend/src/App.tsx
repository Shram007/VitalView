import Header from './components/Header'
import Dashboard from './pages/Dashboard'
import { ThemeProvider } from './lib/theme'

export default function App() {
  return (
    <ThemeProvider>
      <div className="app-shell">
        <Header apiOnline={true} version="1.0.0" />
        <main className="container">
          <Dashboard />
        </main>
      </div>
    </ThemeProvider>
  )
}
