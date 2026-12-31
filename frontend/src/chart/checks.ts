import type { Lab, PatientRecord, Source } from './types.ts'
import { joinWords, lowerFirst, rangeWords, shortDate } from './words.ts'

/** Something in the chart that sits outside its own printed range, or two entries that disagree. */
export interface Check { id: string; title: string; detail: string; source: Source }

export type LabStatus = 'inside' | 'outside' | 'unknown'

/** Compares a lab result with the range printed beside it. Never guesses: no match means "unknown". */
export function labStatus({ result, normalRange }: Pick<Lab, 'result' | 'normalRange'>): LabStatus {
  if (/^(normal|negative)$/i.test(normalRange)) {
    return result.toLowerCase().startsWith(normalRange.toLowerCase()) ? 'inside' : 'outside'
  }

  // Titers such as 1:320 against <1:80 compare by the number after the colon.
  const strip = (text: string) => text.replace(/^([<>]?)\s*1:/, '$1')
  const value = strip(result).match(/^([<>]?)\s*(-?\d+(?:\.\d+)?)/)
  const between = normalRange.match(/^(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)/)
  const limit = strip(normalRange).match(/^([<>])\s*(-?\d+(?:\.\d+)?)/)
  if (!value || (!between && !limit)) return 'unknown'

  const number = Number(value[2])
  if (between) {
    if (value[1]) return 'unknown'
    return number >= Number(between[1]) && number <= Number(between[2]) ? 'inside' : 'outside'
  }
  const bound = Number(limit![2])
  // "<0.2" measured against "<0.2" is inside it.
  if (value[1]) return value[1] === limit![1] && number === bound ? 'inside' : 'unknown'
  return (limit![1] === '<' ? number < bound : number > bound) ? 'inside' : 'outside'
}

/** Charts print no range for blood pressure, so this is where US guidelines start calling it high. */
export const BP_LINE = { systolic: 130, diastolic: 80 }

export function bloodPressureIsAbove(reading: string): boolean {
  const [systolic, diastolic] = reading.split('/').map(Number)
  return systolic >= BP_LINE.systolic || diastolic >= BP_LINE.diastolic
}

// Only plain matches between an allergy and a medicine of that same name or drug class.
const SAME_CLASS: Record<string, string[]> = {
  nsaids: ['aspirin', 'ibuprofen', 'naproxen'],
  aspirin: ['aspirin', 'ibuprofen', 'naproxen'],
  'ace inhibitors': ['lisinopril'],
  codeine: ['codeine'],
  morphine: ['morphine'],
  penicillin: ['penicillin', 'amoxicillin'],
}

export function allergyMatches(record: PatientRecord): { allergy: string; medicines: string[] }[] {
  return record.allergies.flatMap((allergy) => {
    const names = SAME_CLASS[allergy.toLowerCase()] ?? [allergy.toLowerCase()]
    const medicines = record.medications
      .map((medicine) => medicine.name)
      .filter((name) => names.some((match) => name.toLowerCase().includes(match)))
    return medicines.length ? [{ allergy, medicines }] : []
  })
}

export function findChecks(record: PatientRecord): Check[] {
  const checks: Check[] = allergyMatches(record).map(({ allergy, medicines }) => ({
    id: `allergy-${allergy}`,
    title: `${joinWords(medicines)} with ${/^[aeiou]/i.test(allergy) ? 'an' : 'a'} ${lowerFirst(allergy)} allergy`,
    detail: 'Both are on this chart, and they are the same drug or drug class.',
    source: 'medicines',
  }))

  const { bloodPressure, lastUpdated } = record.vitals
  if (bloodPressureIsAbove(bloodPressure)) {
    checks.push({
      id: 'blood-pressure',
      title: `Blood pressure ${bloodPressure}`,
      detail: `${shortDate(lastUpdated)}. Flagged when either number reaches ${BP_LINE.systolic}/${BP_LINE.diastolic}.`,
      source: 'vitals',
    })
  }

  for (const lab of record.labResults) {
    if (labStatus(lab) !== 'outside') continue
    checks.push({
      id: `lab-${lab.test}-${lab.date}`,
      title: `${lab.test} ${lowerFirst(lab.result)}`,
      detail: `${shortDate(lab.date)}. The chart's range is ${rangeWords(lab.normalRange)}.`,
      source: 'labs',
    })
  }
  return checks
}
