import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { fakeVoice, hear, spoken } from './fake-voice'

const JOHN = '#/patient/MRN001234'
const line = (page: Page, text: string) => page.locator('.line', { hasText: text })

test('a visitor picks a patient, hears that patient, and picks another', async ({ page }) => {
  await fakeVoice(page)
  await page.goto('./')
  await expect(page.getByText('82 patients')).toBeVisible()

  await page.getByRole('link', { name: /John Smith/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('John Smith')
  await page.getByRole('button', { name: 'Play the briefing' }).click()
  await expect.poll(() => spoken(page)).toHaveLength(8)
  const john = await spoken(page)
  expect(john[0]).toBe('John Smith, 44, male.')
  expect(john[3]).toContain('hemoglobin A1c was 7.2 percent on January 10, 2024')

  await page.goBack()
  await page.getByRole('link', { name: /Maria Rodriguez/ }).click()
  await expect(page.locator('.lines')).toContainText('Peak Flow was 380 L/min on Feb 10, 2024')
  await expect(page.locator('.lines')).not.toContainText('John Smith')
})

test('the briefing follows the voice, starts from any line, and stops', async ({ page }) => {
  await fakeVoice(page, { lineMs: 60_000 })
  await page.goto(JOHN)
  await page.getByRole('button', { name: 'Play the briefing' }).click()
  await expect(line(page, 'John Smith, 44')).toHaveAttribute('aria-current', 'true')

  await page.getByRole('button', { name: /^Medicines: Lisinopril/ }).click()
  await expect(line(page, 'Medicines: Lisinopril')).toHaveAttribute('aria-current', 'true')
  await expect(page.locator('.line-active')).toHaveCount(1)

  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(page.locator('.line-active')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Play the briefing' })).toBeVisible()
})

test('leaving a patient stops the voice', async ({ page }) => {
  await fakeVoice(page, { lineMs: 300 })
  await page.goto(JOHN)
  await page.getByRole('button', { name: 'Play the briefing' }).click()
  await expect(page.locator('.line-active')).toHaveCount(1)
  await page.getByRole('link', { name: 'All patients' }).click()
  await expect(page.getByText('82 patients')).toBeVisible()
  const said = (await spoken(page)).length
  await page.waitForTimeout(700)
  expect((await spoken(page)).length).toBe(said)
})

test('a browser with no voice says so and keeps the text', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined }))
  await page.goto(JOHN)
  await page.getByRole('button', { name: 'Play the briefing' }).click()
  await expect(page.getByText('This browser has no voice to read with.')).toBeVisible()
  await expect(page.locator('.lines')).toContainText('HbA1c was 7.2%')
})

test('a spoken question is answered aloud and in writing', async ({ page }) => {
  await fakeVoice(page)
  await page.goto(JOHN)
  await page.getByRole('button', { name: 'Ask by voice' }).click()
  await expect(page.getByPlaceholder('Listening…')).toBeVisible()
  await hear(page, 'is he on metformin')
  await expect(page.locator('.answer')).toContainText('Metformin 500mg twice daily, prescribed Dec 15, 2023.')
  await expect.poll(() => spoken(page)).toEqual(['Metformin 500 milligrams twice daily, prescribed December 15, 2023.'])
})

test('typed questions work, and advice is handed back', async ({ page }) => {
  await page.goto(JOHN)
  const ask = async (question: string) => {
    await page.getByLabel('Your question').fill(question)
    await page.getByRole('button', { name: 'Ask', exact: true }).click()
  }
  await ask('is he taking warfarin?')
  await expect(page.locator('.answer')).toContainText("Warfarin isn't on the medicine list.")
  await ask('Should I increase the metformin?')
  await expect(page.locator('.answer')).toContainText("That's a clinical decision, so it's yours.")
  await page.getByRole('button', { name: "What's out of range?" }).click()
  await expect(page.locator('.answer')).toContainText('Blood pressure was 142/88')
})

test('a blocked microphone says what to do instead', async ({ page }) => {
  await fakeVoice(page)
  await page.goto(JOHN)
  await page.getByRole('button', { name: 'Ask by voice' }).click()
  await page.evaluate(() => (window as any).failToHear('not-allowed'))
  await expect(page.getByText('The microphone is blocked for this page. You can type instead.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ask by voice' })).toBeVisible()
})

test('each line leads to the part of the chart it came from', async ({ page }) => {
  await page.goto(JOHN)
  await line(page, 'HbA1c was').getByRole('button', { name: 'Show in chart: Labs' }).click()
  const labs = page.locator('#chart-labs')
  await expect(labs).toBeFocused()
  await expect(labs).toBeInViewport()
  await expect(labs).toContainText('7.2%')
})

test('things to check are per patient', async ({ page }) => {
  await page.goto('#/patient/MRN001234')
  await page.getByRole('checkbox', { name: /Blood pressure 142\/88/ }).check()
  await expect(page.getByText('1 left')).toBeVisible()
  await page.getByRole('link', { name: 'All patients' }).click()
  await page.getByLabel('Search patients').fill('kevin anderson')
  await page.getByRole('link', { name: /Kevin Anderson/ }).click()
  await expect(page.getByRole('checkbox', { name: /Ibuprofen and Naproxen with an aspirin allergy/ })).not.toBeChecked()
})

test('search narrows as you type or speak, and is still there on the way back', async ({ page }) => {
  await fakeVoice(page)
  await page.goto('./')
  await page.getByLabel('Search patients').fill('thyroid')
  const cards = page.locator('.patient-card')
  const count = await cards.count()
  expect(count).toBeGreaterThan(0)
  expect(count).toBeLessThan(12)
  await cards.first().click()
  await page.getByRole('link', { name: 'All patients' }).click()
  await expect(page.getByLabel('Search patients')).toHaveValue('thyroid')

  await page.getByRole('button', { name: 'Search by voice' }).click()
  await hear(page, 'Helen Walker.')
  await expect(cards).toHaveCount(1)
  await page.getByLabel('Search patients').fill('zzz')
  await page.getByRole('button', { name: 'Show everyone' }).click()
  await expect(page.getByText('82 patients')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Only with something to check' }).check()
  await expect(page.getByText('60 patients')).toBeVisible()
  await page.getByRole('button', { name: 'Show 12 more' }).click()
  await expect(cards).toHaveCount(24)
})

test('a wrong record number says so', async ({ page }) => {
  await page.goto('#/patient/NOPE')
  await expect(page.getByText("There's no patient with record number NOPE.")).toBeVisible()
})

test('every page says the patients are made up, and nothing leaves the page', async ({ page, baseURL }) => {
  const outside: string[] = []
  const errors: string[] = []
  page.on('request', (request) => { if (!request.url().startsWith(baseURL!) && !request.url().startsWith('data:')) outside.push(request.url()) })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  for (const path of ['./', JOHN]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText('Every patient here is made up.')).toBeVisible()
  }
  await page.getByLabel('Your question').fill('any allergies?')
  await page.keyboard.press('Enter')
  await expect(page.locator('.answer')).toContainText('penicillin and shellfish')
  expect(outside).toEqual([])
  expect(errors).toEqual([])
})

for (const theme of ['light', 'dark']) {
  test(`pages fit the screen and pass the accessibility checks in ${theme}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
    for (const path of ['./', JOHN]) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (path === JOHN) {
        await page.getByRole('button', { name: 'Any allergies?' }).click()
        await page.getByRole('button', { name: 'Show in chart: Vitals' }).first().click()
      }
      const wider = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(wider).toBe(0)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map((each) => `${each.id}: ${each.nodes[0].target} ${each.nodes[0].failureSummary}`)).toEqual([])
    }
  })
}
