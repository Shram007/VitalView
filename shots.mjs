import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const { chromium, webkit, devices } = createRequire(process.cwd() + '/package.json')('@playwright/test')
const which = process.argv[2]
const out = `../shots/${which}`; mkdirSync(out, { recursive: true })
const server = which === 'after'
  ? spawn('node', ['e2e/serve.mjs'], { stdio: 'inherit' })
  : spawn('python3', ['-m', 'http.server', '4180', '-d', 'dist-old'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 1500))
const base = which === 'after' ? 'http://localhost:4173/VitalView/' : 'http://localhost:4180/'
const sizes = [['laptop', chromium, { viewport: { width: 1280, height: 800 } }], ['phone', chromium, devices['Pixel 7']], ['iphone', webkit, devices['iPhone 14']]]
for (const [name, engine, use] of sizes) {
  if (which === 'before' && name === 'iphone') continue
  const browser = await engine.launch()
  const page = await (await browser.newContext({ ...use, reducedMotion: 'reduce' })).newPage()
  const shot = (n) => page.screenshot({ path: `${out}/${n}-${name}.png` })
  await page.goto(base); await page.waitForTimeout(600)
  await shot('1-patients')
  if (which === 'before') {
    await page.locator('.patient-card-ultra-sleek').nth(1).click(); await page.waitForTimeout(500)
    await page.getByText('Read Transcription').click(); await page.waitForTimeout(300)
    if (name === 'phone') { await shot('2-patient-top'); await page.getByText('Hide Transcription').scrollIntoViewIfNeeded() }
    await shot('2-patient')
  } else {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'speechSynthesis', { value: { speak(w) { setTimeout(() => { w.onstart?.(); if (!/^Blood/.test(w.text)) w.onend?.() }, 0) }, cancel() {} } })
      window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t } }
    })
    await page.goto(base + '?a#/patient/MRN001234'); await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Play the briefing' }).click(); await page.waitForTimeout(400)
    await shot('2-briefing')
    await page.screenshot({ path: `${out}/2-briefing-full-${name}.png`, fullPage: true })
    await page.getByLabel('Your question').fill('Any allergies?'); await page.keyboard.press('Enter')
    await page.locator('.ask').scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await shot('3-ask')
    await page.goto(base + '?b#/patient/MRN011234'); await page.waitForTimeout(400)
    await page.getByRole('button', { name: 'Switch to dark mode' }).click(); await page.waitForTimeout(300); await shot('4-dark')
  }
  await browser.close()
}
server.kill()
