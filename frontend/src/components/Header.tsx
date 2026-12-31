import { useTheme } from '../lib/theme'
import { MoonIcon, PulseIcon, SunIcon } from './icons'

export default function Header() {
  const { theme, toggleTheme } = useTheme()
  const other = theme === 'light' ? 'dark' : 'light'
  return (
    <header className="header">
      <div className="header-inner">
        <a className="brand" href="#/">
          <span className="logo"><PulseIcon /></span>
          Vital View
        </a>
        <button className="btn btn-quiet btn-icon" onClick={toggleTheme} aria-label={`Switch to ${other} mode`} title={`Switch to ${other} mode`}>
          {theme === 'light' ? <MoonIcon /> : <SunIcon />}
        </button>
      </div>
      <p className="sample-note">
        <strong>Sample data.</strong> Every patient here is made up. This is a demo, not a medical device or medical advice.
      </p>
    </header>
  )
}
