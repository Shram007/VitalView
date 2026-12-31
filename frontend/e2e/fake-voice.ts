import type { Page } from '@playwright/test'

/**
 * Test browsers have no voice and no speech recognition, so these stand in for both.
 * `window.spoken` holds what was said. `window.hear(words)` plays the part of the visitor speaking.
 */
export async function fakeVoice(page: Page, { lineMs = 0 } = {}) {
  await page.addInitScript((ms) => {
    const w = window as any
    w.spoken = []
    let timers: number[] = []
    const synth = {
      speak(words: any) {
        w.spoken.push(words.text)
        timers.push(window.setTimeout(() => {
          words.onstart?.()
          timers.push(window.setTimeout(() => words.onend?.(), ms))
        }, 0))
      },
      cancel() { timers.forEach(clearTimeout); timers = [] },
    }
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
    w.SpeechSynthesisUtterance = class { text: string; constructor(text: string) { this.text = text } }

    class Recognition {
      onresult: any; onerror: any; onend: any
      start() { w.listener = this }
      abort() { this.onend?.() }
    }
    w.SpeechRecognition = Recognition
    w.webkitSpeechRecognition = Recognition
    w.hear = (words: string) => {
      w.listener.onresult({ results: [Object.assign([{ transcript: words }], { isFinal: true })] })
      w.listener.onend()
    }
    w.failToHear = (error: string) => { w.listener.onerror({ error }); w.listener.onend() }
  }, lineMs)
}

export const spoken = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).spoken)
export const hear = (page: Page, words: string) => page.evaluate((said) => (window as any).hear(said), words)
