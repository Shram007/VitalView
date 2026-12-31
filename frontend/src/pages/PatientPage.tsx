import { useEffect, useMemo, useRef, useState } from 'react'
import AskBox from '../components/AskBox'
import BriefingPlayer from '../components/BriefingPlayer'
import Chart, { sectionId } from '../components/Chart'
import CheckList from '../components/CheckList'
import { BackIcon } from '../components/icons'
import { buildBriefing, visitReason } from '../chart/briefing'
import { findChecks } from '../chart/checks'
import type { Line, PatientRecord, Source } from '../chart/types'
import { spoken } from '../chart/words'
import { makeAudio, writeAiBriefing, type Backend } from '../lib/backend'
import { useSpeaker } from '../voice/useSpeaker'

interface Props { record: PatientRecord; knownMedicines: string[]; backend: Backend | null }

const BY_RULES = 'Written from this chart by fixed rules in your browser, not by an AI model.'

export default function PatientPage({ record, knownMedicines, backend }: Props) {
  const { demographics } = record
  const byRules = useMemo(() => buildBriefing(record), [record])
  const checks = useMemo(() => findChecks(record), [record])
  const [byAi, setByAi] = useState<Line[] | null>(null)
  const [aiState, setAiState] = useState<'idle' | 'writing' | string>('idle')
  const [shown, setShown] = useState<Source | null>(null)
  const { status, activeId, say, stop } = useSpeaker(backend?.voice ? makeAudio : undefined)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
    document.title = `${demographics.name} · Vital View`
    return () => { document.title = 'Vital View' }
  }, [demographics.name])

  const showSource = (source: Source) => {
    setShown(source)
    const section = document.getElementById(sectionId(source))
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    section?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' })
    section?.focus({ preventScroll: true })
  }

  const switchWriter = async () => {
    stop()
    if (byAi) return setByAi(null)
    setAiState('writing')
    try {
      const sentences = await writeAiBriefing(demographics.mrn)
      setByAi(sentences.map((text, index) => ({ id: `ai-${index}`, text, say: spoken(text) })))
      setAiState('idle')
    } catch (error) {
      setAiState(error instanceof Error ? error.message : 'The AI briefing failed.')
    }
  }

  return (
    <>
      <a className="back" href="#/"><BackIcon /> All patients</a>
      <div className="patient-head">
        <h1 ref={heading} tabIndex={-1}>{demographics.name}</h1>
        <p>{demographics.age}, {demographics.gender.toLowerCase()}. {visitReason(record)}</p>
      </div>

      <div className="columns">
        <div className="column">
          <BriefingPlayer
            lines={byAi ?? byRules}
            note={byAi ? `Written by ${backend?.ai}. Its numbers and medicines were matched to the chart; read it against the chart yourself.` : BY_RULES}
            silentNote={`${backend?.voice ? 'The voice could not be played.' : 'This browser has no voice to read with.'} The whole briefing is written below.`}
            status={status}
            activeId={activeId}
            onSay={say}
            onStop={stop}
            onShowSource={showSource}
          />
          {backend?.ai && (
            <div className="writer">
              <button className="btn btn-quiet" onClick={switchWriter} disabled={aiState === 'writing'}>
                {aiState === 'writing' ? 'Writing…' : byAi ? 'Back to the rule-based briefing' : `Write it with ${backend.ai}`}
              </button>
              {aiState !== 'idle' && aiState !== 'writing' && <p className="notice" role="status">{aiState}</p>}
            </div>
          )}
          <AskBox record={record} knownMedicines={knownMedicines} onSay={say} onQuiet={stop} onShowSource={showSource} />
        </div>
        <div className="column">
          <CheckList checks={checks} />
          <Chart record={record} shown={shown} />
        </div>
      </div>
    </>
  )
}
