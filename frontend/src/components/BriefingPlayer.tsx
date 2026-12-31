import type { Line, Source } from '../chart/types'
import { SOURCE_NAMES } from '../chart/types'
import { speakingSeconds } from '../chart/briefing'
import type { SpeakerStatus } from '../voice/useSpeaker'
import { PlayIcon, StopIcon } from './icons'

interface Props {
  lines: Line[]
  note: string
  status: SpeakerStatus
  activeId: string | null
  onSay: (lines: Line[]) => void
  onStop: () => void
  onShowSource: (source: Source) => void
}

const roundUpToFive = (seconds: number) => Math.ceil(seconds / 5) * 5

export default function BriefingPlayer({ lines, note, status, activeId, onSay, onStop, onShowSource }: Props) {
  const speaking = status === 'speaking'
  return (
    <section className="panel briefing" aria-labelledby="briefing-title">
      <div className="briefing-top">
        <button className="play" onClick={() => (speaking ? onStop() : onSay(lines))} aria-label={speaking ? 'Stop' : 'Play the briefing'}>
          {speaking ? <StopIcon /> : <PlayIcon />}
        </button>
        <div>
          <h2 id="briefing-title">Briefing</h2>
          <p className="muted">About {roundUpToFive(speakingSeconds(lines))} seconds. Tap a line to hear it from there.</p>
        </div>
      </div>
      {status === 'silent' && <p className="notice" role="status">This browser has no voice to read with. The whole briefing is written below.</p>}
      <ol className="lines">
        {lines.map((line, index) => (
          <li key={line.id} className={line.id === activeId ? 'line line-active' : 'line'} aria-current={line.id === activeId || undefined}>
            <button className="line-text" onClick={() => onSay(lines.slice(index))}>{line.text}</button>
            {line.source && (
              <button className="source" onClick={() => onShowSource(line.source!)} aria-label={`Show in chart: ${SOURCE_NAMES[line.source]}`}>
                {SOURCE_NAMES[line.source]}
              </button>
            )}
          </li>
        ))}
      </ol>
      <p className="fine-print">{note}</p>
    </section>
  )
}
