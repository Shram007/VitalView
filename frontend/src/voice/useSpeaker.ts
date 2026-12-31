import { useCallback, useEffect, useRef, useState } from 'react'
import type { Line } from '../chart/types'

export type SpeakerStatus = 'idle' | 'speaking' | 'silent'

/** Turns text into audio on the server. Only set when the backend has an ElevenLabs key. */
export type MakeAudio = (text: string) => Promise<Blob>

const START_WITHIN_MS = 4000

/**
 * Reads lines aloud with the browser's own voice, one line at a time, so the page can follow along.
 * One line at a time also keeps clear of Chrome cutting off long speech.
 */
export function useSpeaker(makeAudio?: MakeAudio) {
  const [status, setStatus] = useState<SpeakerStatus>('idle')
  const [activeId, setActiveId] = useState<string | null>(null)
  const run = useRef(0)
  const audio = useRef<HTMLAudioElement | null>(null)
<<<<<<< HEAD
=======
  // Chrome can forget an utterance nobody holds on to, and then never says that it ended.
  const utterance = useRef<SpeechSynthesisUtterance | null>(null)
>>>>>>> feat/working-demo

  const silence = useCallback(() => {
    run.current += 1
    window.speechSynthesis?.cancel()
    audio.current?.pause()
    audio.current = null
  }, [])

  const stop = useCallback(() => {
    silence()
    setStatus('idle')
    setActiveId(null)
  }, [silence])

  useEffect(() => silence, [silence])

  const say = useCallback(
    (lines: Line[]) => {
      silence()
      const mine = run.current
      const current = () => run.current === mine
      const finish = (next: SpeakerStatus) => {
        if (!current()) return
        silence()
        setStatus(next)
        setActiveId(null)
      }
      if (!lines.length) return
      setStatus('speaking')

      if (makeAudio) {
        setActiveId(null)
        makeAudio(lines.map((line) => line.say).join(' '))
          .then((blob) => {
            if (!current()) return
            const url = URL.createObjectURL(blob)
            const player = new Audio(url)
            audio.current = player
            player.onended = () => { URL.revokeObjectURL(url); finish('idle') }
            player.onerror = () => { URL.revokeObjectURL(url); finish('silent') }
            return player.play()
          })
          .catch(() => finish('silent'))
        return
      }

      const synth = window.speechSynthesis
      if (!synth) return finish('silent')

      const speakFrom = (index: number) => {
        if (!current()) return
        if (index >= lines.length) return finish('idle')
        const words = new SpeechSynthesisUtterance(lines[index].say)
<<<<<<< HEAD
=======
        utterance.current = words
>>>>>>> feat/working-demo
        words.lang = 'en-US'
        // Some browsers have the feature but no voice, and never say so.
        const noVoice = window.setTimeout(() => finish('silent'), START_WITHIN_MS)
        words.onstart = () => {
          window.clearTimeout(noVoice)
          if (current()) setActiveId(lines[index].id)
        }
        words.onend = () => { window.clearTimeout(noVoice); speakFrom(index + 1) }
        words.onerror = () => { window.clearTimeout(noVoice); finish('silent') }
        synth.speak(words)
      }
      speakFrom(0)
    },
    [makeAudio, silence],
  )

  return { status, activeId, say, stop }
}
