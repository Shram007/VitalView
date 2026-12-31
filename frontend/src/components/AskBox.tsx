import { useState, type FormEvent } from 'react'
import { askChart, EXAMPLE_QUESTIONS, type Answer } from '../chart/ask'
import type { Line, PatientRecord, Source } from '../chart/types'
import { SOURCE_NAMES } from '../chart/types'
import { useListener } from '../voice/useListener'
import { MicIcon } from './icons'

interface Props {
  record: PatientRecord
  knownMedicines: string[]
  onSay: (lines: Line[]) => void
  onQuiet: () => void
  onShowSource: (source: Source) => void
}

export default function AskBox({ record, knownMedicines, onSay, onQuiet, onShowSource }: Props) {
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState<{ question: string; answer: Answer } | null>(null)

  const ask = (words: string, aloud: boolean) => {
    if (!words.trim()) return
    const answer = askChart(words, record, knownMedicines)
    setAsked({ question: words.trim(), answer })
    setQuestion('')
    if (aloud) onSay(answer.lines)
    else onQuiet()
  }

  const listener = useListener((words) => ask(words, true), setQuestion)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    listener.stop()
    ask(question, false)
  }

  const sources = asked ? [...new Set(asked.answer.lines.flatMap((line) => line.source ?? []))] : []

  return (
    <section className="panel ask" aria-labelledby="ask-title">
      <h2 id="ask-title">Ask about this chart</h2>
      <form className="ask-form" onSubmit={submit}>
        <input
          className="input"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={listener.listening ? 'Listening…' : 'Is he taking metformin?'.replace('he', record.demographics.gender === 'Female' ? 'she' : 'he')}
          aria-label="Your question"
          enterKeyHint="send"
        />
        {listener.supported && (
          <button
            type="button"
            className={listener.listening ? 'btn btn-icon btn-listening' : 'btn btn-icon btn-quiet'}
            aria-label={listener.listening ? 'Stop listening' : 'Ask by voice'}
            aria-pressed={listener.listening}
            onClick={() => {
              if (listener.listening) return listener.stop()
              onQuiet()
              listener.start()
            }}
          >
            <MicIcon />
          </button>
        )}
        <button className="btn" disabled={!question.trim()}>Ask</button>
      </form>
      {listener.problem && <p className="notice" role="status">{listener.problem}</p>}

      <div className="chips">
        {EXAMPLE_QUESTIONS.map((example) => (
          <button key={example} className="chip" onClick={() => ask(example, false)}>{example}</button>
        ))}
      </div>

      <div aria-live="polite">
        {asked && (
          <div className="answer">
            <p className="answer-question">{asked.question}</p>
            {asked.answer.lines.map((line) => <p key={line.id} className="answer-line">{line.text}</p>)}
            <div className="answer-actions">
              <button className="source" onClick={() => onSay(asked.answer.lines)}>Hear it</button>
              {sources.map((source) => (
                <button key={source} className="source" onClick={() => onShowSource(source)} aria-label={`Show in chart: ${SOURCE_NAMES[source]}`}>
                  {SOURCE_NAMES[source]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="fine-print">
        {listener.supported
          ? 'Your browser turns speech into text. Some browsers, Chrome included, send the audio to their own server for that.'
          : "This browser can't listen, so type your question."}
      </p>
    </section>
  )
}
