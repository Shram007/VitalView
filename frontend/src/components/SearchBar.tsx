import { useState } from 'react'

type Props = {
  onSearch: (query: string) => void
  placeholder?: string
}

export default function SearchBar({ onSearch, placeholder = 'Search by name, ID, or condition…' }: Props) {
  const [q, setQ] = useState('')
  return (
    <div className="search-row">
      <input
        className="search-input"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label="Search patients"
      />
      <button className="btn" onClick={() => onSearch(q)} disabled={!q.trim()}>
        Search
      </button>
      <button
        className="btn"
        style={{ background: 'transparent', color: 'var(--text)', border: '1px solid var(--card-border)' }}
        onClick={() => {
          setQ('')
          onSearch('')
        }}
      >
        Clear
      </button>
    </div>
  )
}
