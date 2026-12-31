// Chart shorthand turned into words: once for reading, once for speaking.

const date = (iso: string, month: 'short' | 'long') => {
  const day = new Date(iso)
  if (Number.isNaN(day.getTime())) return iso
  // Chart dates have no time zone. Reading them as local time shows the day before in the US.
  return day.toLocaleDateString('en-US', { year: 'numeric', month, day: 'numeric', timeZone: 'UTC' })
}

export const shortDate = (iso: string) => date(iso, 'short')
export const longDate = (iso: string) => date(iso, 'long')

const PROPER = /^(Alzheimer|Crohn|Graves|Hashimoto|Parkinson|Mohs)/

/** Lower-cases the first word unless it is a name or an abbreviation such as "ACE" or "HbA1c". */
export function lowerFirst(text: string): string {
  const first = text.split(/[\s-]/)[0]
  return /[A-Z]/.test(first.slice(1)) || first === 'I' || PROPER.test(first) ? text : text.charAt(0).toLowerCase() + text.slice(1)
}

export function joinWords(items: string[]): string {
  if (items.length < 2) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** "<7%" reads as "under 7%", "0.7-1.3 mg/dL" as "0.7 to 1.3 mg/dL". */
export function rangeWords(range: string): string {
  return lowerFirst(range)
    .replace(/^</, 'under ')
    .replace(/^>/, 'over ')
    .replace(/^(-?[\d.]+)\s*-\s*(-?[\d.]+)/, '$1 to $2')
}

const SPOKEN: [RegExp, string][] = [
  [/\b(\d+)\/30\b/g, '$1 out of 30'],
  [/\b1:(\d+)/g, '1 to $1'],
  [/mL\/min\/1\.73m²/g, 'milliliters per minute'],
  [/mg\/dL/g, 'milligrams per deciliter'],
  [/ng\/mL/g, 'nanograms per milliliter'],
  [/pg\/mL/g, 'picograms per milliliter'],
  [/ng\/dL/g, 'nanograms per deciliter'],
  [/g\/dL/g, 'grams per deciliter'],
  [/mg\/g/g, 'milligrams per gram'],
  [/mg\/L/g, 'milligrams per liter'],
  [/mIU\/mL/g, 'milli international units per milliliter'],
  [/mIU\/L/g, 'milli international units per liter'],
  [/IU\/mL/g, 'international units per milliliter'],
  [/L\/min/g, 'liters per minute'],
  [/mm\/hr/g, 'millimeters per hour'],
  [/(\d)\s*mcg\b/g, '$1 micrograms'],
  [/(\d)\s*mg\b/g, '$1 milligrams'],
  [/(\d)\s*g\b/g, '$1 grams'],
  [/(\d)\s*IU\b/g, '$1 international units'],
  [/(\d)\s*ppb\b/g, '$1 parts per billion'],
  [/(\d)\s*bpm\b/g, '$1 beats per minute'],
  [/(\d)\s*lbs\b/g, '$1 pounds'],
  [/(\d)°F/g, '$1 degrees'],
  [/%/g, ' percent'],
  [/([a-z])\/(?=[A-Za-z\d])/g, '$1 and '],
  [/(^|\s)-(\d)/g, '$1minus $2'],
  [/\bHbA1c\b/g, 'hemoglobin A1c'],
  [/\bNSAIDs\b/g, 'N-sayds'],
  [/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}, \d{4})/g, '$1. $2'],
]

const MONTHS: Record<string, string> = {
  Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', Jun: 'June', Jul: 'July',
  Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December',
}

/** The same sentence with units, dates and abbreviations spelled out for a voice. */
export function spoken(text: string): string {
  return SPOKEN.reduce((words, [from, to]) => words.replace(from, to), text)
    .replace(/\b([A-Z][a-z]{2})\. (\d{1,2}, \d{4})/g, (_, month, rest) => `${MONTHS[month] ?? month} ${rest}`)
}
