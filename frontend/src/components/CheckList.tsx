import { useState } from 'react'
import type { Check } from '../chart/checks'

/** What to look at before walking in. Ticks last while the patient is open. */
export default function CheckList({ checks }: { checks: Check[] }) {
  const [done, setDone] = useState<string[]>([])
  const toggle = (id: string) => setDone((ids) => (ids.includes(id) ? ids.filter((each) => each !== id) : [...ids, id]))

  return (
    <section className="panel" aria-labelledby="checks-title">
      <h2 id="checks-title">To check{checks.length > 0 && <span className="count">{checks.length - done.length} left</span>}</h2>
      {checks.length ? (
        <ul className="checks">
          {checks.map((check) => (
            <li key={check.id}>
              <label className={done.includes(check.id) ? 'check check-done' : 'check'}>
                <input type="checkbox" checked={done.includes(check.id)} onChange={() => toggle(check.id)} />
                <span>
                  <span className="check-title">{check.title}</span>
                  <span className="check-detail">{check.detail}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Nothing on this chart is outside its range.</p>
      )}
    </section>
  )
}
