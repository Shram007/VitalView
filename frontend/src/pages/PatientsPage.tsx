import PatientCard from '../components/PatientCard'
import { MicIcon } from '../components/icons'
import { matches, type Patient } from '../lib/patients'
import { useListener } from '../voice/useListener'

export interface ListState { query: string; onlyToCheck: boolean; shown: number }

const PAGE = 12
export const FIRST_LIST: ListState = { query: '', onlyToCheck: false, shown: PAGE }

interface Props { patients: Patient[]; list: ListState; onChange: (list: ListState) => void }

export default function PatientsPage({ patients, list, onChange }: Props) {
  const { query, onlyToCheck, shown } = list
  const found = patients.filter((patient) => (!onlyToCheck || patient.checks > 0) && matches(patient, query.trim()))
  const search = (words: string) => onChange({ ...list, query: words, shown: PAGE })
  // Recognisers like to end a name with a full stop.
  const listener = useListener((words) => search(words.replace(/[.?!]$/, '')), search)

  return (
    <>
      <div className="intro">
        <h1>Know the chart before you walk in</h1>
        <p>Pick a patient to hear a briefing of a minute or less, then ask about the rest by voice or by typing.</p>
      </div>

      <div className="search">
        <input
          className="input"
          type="search"
          value={query}
          onChange={(event) => search(event.target.value)}
          placeholder={listener.listening ? 'Listening…' : 'Name, condition or medicine'}
          aria-label="Search patients"
        />
        {listener.supported && (
          <button
            className={listener.listening ? 'btn btn-icon btn-listening' : 'btn btn-icon btn-quiet'}
            aria-label={listener.listening ? 'Stop listening' : 'Search by voice'}
            aria-pressed={listener.listening}
            onClick={listener.listening ? listener.stop : listener.start}
          >
            <MicIcon />
          </button>
        )}
      </div>
      {listener.problem && <p className="notice" role="status">{listener.problem}</p>}

      <div className="list-bar">
        <p className="muted" role="status">{found.length} {found.length === 1 ? 'patient' : 'patients'}</p>
        <label className="switch">
          <input type="checkbox" checked={onlyToCheck} onChange={(event) => onChange({ ...list, onlyToCheck: event.target.checked, shown: PAGE })} />
          Only with something to check
        </label>
      </div>

      {found.length ? (
        <div className="grid">
          {found.slice(0, shown).map((patient) => <PatientCard key={patient.record.demographics.mrn} patient={patient} />)}
        </div>
      ) : (
        <div className="empty">
          <p>No patient matches “{query}”.</p>
          <button className="btn btn-quiet" onClick={() => onChange(FIRST_LIST)}>Show everyone</button>
        </div>
      )}
      {found.length > shown && (
        <button className="btn btn-quiet more" onClick={() => onChange({ ...list, shown: shown + PAGE })}>
          Show {Math.min(PAGE, found.length - shown)} more
        </button>
      )}
    </>
  )
}
