import StatusBadge from './StatusBadge'
import ThemeToggle from './ThemeToggle'

type Props = {
  apiOnline: boolean
  version?: string
}

export default function Header({ apiOnline, version }: Props) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="brand">
          <div className="logo" aria-hidden />
          <span>Doctor Copilot</span>
        </div>
        <div className="header-actions">
          <ThemeToggle />
          <StatusBadge online={apiOnline} version={version} />
          <a className="link" href="http://localhost:8000/docs" target="_blank" rel="noreferrer">
            API Docs
          </a>
        </div>
      </div>
    </header>
  )
}
