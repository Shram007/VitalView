import { useCallback, useEffect, useRef, useState } from 'react'

// The browser's speech recognition. TypeScript's DOM types do not include it yet.
interface RecognitionEvent { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
interface Recognition {
  lang: string
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

const PROBLEMS: Record<string, string> = {
  'not-allowed': 'The microphone is blocked for this page. You can type instead.',
  'service-not-allowed': "This browser won't listen on this page. You can type instead.",
  'no-speech': "I didn't hear anything. Try again, or type.",
  'audio-capture': 'No microphone was found. You can type instead.',
  network: "The browser couldn't reach its speech service. You can type instead.",
}

/** Listens for one question with the browser's own speech recognition, where it has one. */
export function useListener(onHeard: (words: string) => void, onPartial?: (words: string) => void) {
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const recognition = useRef<Recognition | null>(null)
  const handlers = useRef({ onHeard, onPartial })
  handlers.current = { onHeard, onPartial }

  const { SpeechRecognition, webkitSpeechRecognition } = window as RecognitionWindow
  const Recogniser = SpeechRecognition ?? webkitSpeechRecognition

  const stop = useCallback(() => {
    recognition.current?.abort()
    recognition.current = null
    setListening(false)
  }, [])

  useEffect(() => () => recognition.current?.abort(), [])

  const start = useCallback(() => {
    if (!Recogniser) return
    recognition.current?.abort()
    const mine = new Recogniser()
    const current = () => recognition.current === mine
    recognition.current = mine
    mine.lang = 'en-US'
    mine.interimResults = true
    mine.onresult = (event) => {
      if (!current()) return
      const results = Array.from(event.results)
      const words = results.map((result) => result[0].transcript).join('').trim()
      if (results[results.length - 1].isFinal) handlers.current.onHeard(words)
      else handlers.current.onPartial?.(words)
    }
    mine.onerror = ({ error }) => {
      if (current() && error !== 'aborted') setProblem(PROBLEMS[error] ?? "Listening didn't work. You can type instead.")
    }
    mine.onend = () => { if (current()) { recognition.current = null; setListening(false) } }
    setProblem(null)
    setListening(true)
    try {
      mine.start()
    } catch {
      setProblem("Listening didn't work. You can type instead.")
      stop()
    }
  }, [Recogniser, stop])

  return { supported: Boolean(Recogniser), listening, problem, start, stop }
}
