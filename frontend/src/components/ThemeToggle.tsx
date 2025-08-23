import { useTheme } from '../lib/theme'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      className="btn"
      style={{
        background: 'transparent',
        color: 'var(--text)',
        border: '1px solid var(--border)',
        padding: '8px 12px',
        fontSize: '14px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      {theme === 'light' ? (
        <>
          <span style={{ fontSize: '16px' }}>🌙</span>
          Dark
        </>
      ) : (
        <>
          <span style={{ fontSize: '16px' }}>☀️</span>
          Light
        </>
      )}
    </button>
  )
}
