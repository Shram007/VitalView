import { expect, test, type Page } from '@playwright/test'
import { fakeVoice, spoken } from './fake-voice'

// The build used with the FastAPI backend. The backend's answers are played by the test.
const JOHN = '/with-backend/#/patient/MRN001234'

const answer = (page: Page, path: string, status: number, json: unknown) =>
  page.route(`**/api/${path}`, (route) => route.fulfill({ status, json }))

test('a model can write the briefing, and the page says so', async ({ page }) => {
  await fakeVoice(page)
  await answer(page, 'health', 200, { status: 'ok', ai: 'some-model', voice: false })
  await answer(page, 'users/MRN001234/briefing', 200, { model: 'some-model', sentences: ['The patient has tingling feet.', 'HbA1c was 7.2%.'] })
  await page.goto(JOHN)
  await page.getByRole('button', { name: 'Write it with some-model' }).click()
  await expect(page.locator('.line')).toHaveCount(2)
  await expect(page.getByText(/^Written by some-model\./)).toBeVisible()
  await page.getByRole('button', { name: 'Play the briefing' }).click()
  await expect.poll(() => spoken(page)).toEqual(['The patient has tingling feet.', 'hemoglobin A1c was 7.2 percent.'])
  await page.getByRole('button', { name: 'Back to the rule-based briefing' }).click()
  await expect(page.locator('.line')).toHaveCount(8)
})

test('a dropped model briefing says why and leaves the rule-based one', async ({ page }) => {
  await answer(page, 'health', 200, { status: 'ok', ai: 'some-model', voice: false })
  await answer(page, 'users/MRN001234/briefing', 502, { detail: "The model's briefing was dropped: 152 is not in this chart." })
  await page.goto(JOHN)
  await page.getByRole('button', { name: 'Write it with some-model' }).click()
  await expect(page.getByText("The model's briefing was dropped: 152 is not in this chart.")).toBeVisible()
  await expect(page.locator('.line')).toHaveCount(8)
})

test('with no backend running it works like the demo', async ({ page }) => {
  await answer(page, 'health', 500, {})
  await page.goto(JOHN)
  await expect(page.locator('.line')).toHaveCount(8)
  await expect(page.getByRole('button', { name: /^Write it with/ })).toHaveCount(0)
})

test('a server voice reads the whole briefing', async ({ page }) => {
  await answer(page, 'health', 200, { status: 'ok', ai: null, voice: true })
  let sent = ''
  await page.route('**/api/speech', (route) => {
    sent = route.request().postDataJSON().text
    return route.fulfill({ status: 502, json: { detail: 'ElevenLabs refused the request (401).' } })
  })
  await page.goto(JOHN)
  await page.getByRole('button', { name: 'Play the briefing' }).click()
  await expect(page.getByText('The voice could not be played.')).toBeVisible()
  expect(sent).toContain('Metformin 500 milligrams twice daily')
})
