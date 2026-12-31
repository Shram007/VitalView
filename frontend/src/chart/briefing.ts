import { allergyMatches, bloodPressureIsAbove, BP_LINE, labStatus } from './checks.ts'
import type { Lab, Line, PatientRecord, Source } from './types.ts'
import { joinWords, lowerFirst, rangeWords, shortDate, spoken } from './words.ts'

const line = (id: string, text: string, source?: Source, say = text): Line => ({ id, text, say: spoken(say), source })

export function visitReason(record: PatientRecord): string {
  return record.chief_complaint ?? 'No reason given'
}

export function whoLine({ demographics: { name, age, gender } }: PatientRecord): Line {
  return line('who', `${name}, ${age}, ${gender.toLowerCase()}.`, 'details')
}

export function reasonLine(record: PatientRecord): Line {
  return line('reason', `Here for: ${lowerFirst(visitReason(record))}.`, 'reason')
}

export function allergyMatchLines(record: PatientRecord): Line[] {
  return allergyMatches(record).map(({ allergy, medicines }) =>
    line(
      `match-${allergy}`,
      `The chart lists an allergy to ${lowerFirst(allergy)}, and ${joinWords(medicines)} ${medicines.length > 1 ? 'are' : 'is'} on the medicine list.`,
      'medicines',
    ),
  )
}

export function bloodPressureLine({ vitals }: PatientRecord): Line {
  const above = bloodPressureIsAbove(vitals.bloodPressure)
  const tail = above ? ` It's flagged when either number reaches ${BP_LINE.systolic}/${BP_LINE.diastolic}.` : ''
  const text = `Blood pressure was ${vitals.bloodPressure} on ${shortDate(vitals.lastUpdated)}.${tail}`
  return line('blood-pressure', text, 'vitals', text.replace(/(\d+)\/(\d+)/g, '$1 over $2'))
}

export function labLine(lab: Lab): Line {
  const range = `The chart's range is ${rangeWords(lab.normalRange)}.`
  const result = `${lab.test} was ${lowerFirst(lab.result)} on ${shortDate(lab.date)}`
  return line(
    `lab-${lab.test}-${lab.date}`,
    labStatus(lab) === 'inside' ? `${result}, inside the chart's range.` : `${result}. ${range}`,
    'labs',
  )
}

export function medicinesLine({ medications }: PatientRecord): Line {
  const each = medications.map(({ name, dosage, frequency }) => `${name} ${dosage} ${lowerFirst(frequency)}`)
  return line('medicines', each.length ? `Medicines: ${joinWords(each)}.` : 'No medicines on this chart.', 'medicines')
}

export function allergiesLine({ allergies }: PatientRecord): Line {
  const real = allergies.filter((allergy) => !/^none/i.test(allergy))
  return line('allergies', real.length ? `Allergies: ${joinWords(real.map(lowerFirst))}.` : 'No known allergies.', 'allergies')
}

export function visitLines({ pastVisits }: PatientRecord): Line[] {
  if (!pastVisits.length) return [line('visits', 'No past visits on this chart.', 'visits')]
  return pastVisits.map(({ date, diagnosis, treatment, provider }, index) =>
    line(
      `visit-${date}`,
      `${index ? 'Before that' : 'Last visit'}: ${shortDate(date)} with ${provider}, ${lowerFirst(diagnosis)}. ${treatment}.`,
      'visits',
      `${index ? 'Before that' : 'Last visit'}: ${shortDate(date)} with ${provider.replace('Dr.', 'Doctor')}, ${lowerFirst(diagnosis)}. ${treatment}.`,
    ),
  )
}

export function outsideRangeLines(record: PatientRecord): Line[] {
  return [
    ...allergyMatchLines(record),
    ...(bloodPressureIsAbove(record.vitals.bloodPressure) ? [bloodPressureLine(record)] : []),
    ...record.labResults.filter((lab) => labStatus(lab) === 'outside').map(labLine),
  ]
}

function insideRangeLine(record: PatientRecord): Line[] {
  const names = record.labResults.filter((lab) => labStatus(lab) === 'inside').map((lab) => lab.test)
<<<<<<< HEAD
  if (!bloodPressureIsAbove(record.vitals.bloodPressure)) names.unshift(`blood pressure at ${record.vitals.bloodPressure}`)
  if (!names.length) return []
  const text = `In range: ${joinWords(names)}.`
  return [line('inside', text, record.labResults.length ? 'labs' : 'vitals', text.replace(/(\d+)\/(\d+)/, '$1 over $2'))]
=======
  const source = names.length ? 'labs' : 'vitals'
  if (!bloodPressureIsAbove(record.vitals.bloodPressure)) names.unshift(`blood pressure at ${record.vitals.bloodPressure}`)
  if (!names.length) return []
  const text = `In range: ${joinWords(names)}.`
  return [line('inside', text, source, text.replace(/(\d+)\/(\d+)/, '$1 over $2'))]
>>>>>>> feat/working-demo
}

/** The whole briefing. Every sentence is built from chart fields by fixed rules, and says which part it read. */
export function buildBriefing(record: PatientRecord): Line[] {
  return [
    whoLine(record),
    reasonLine(record),
    ...outsideRangeLines(record),
    medicinesLine(record),
    allergiesLine(record),
    ...visitLines(record).slice(0, 1),
    ...insideRangeLine(record),
  ]
}

/** Seconds to read the lines aloud at 150 words a minute, a usual pace for clear speech. */
export function speakingSeconds(lines: Line[]): number {
  const words = lines.flatMap((each) => each.say.split(/\s+/)).length
  return Math.round((words / 150) * 60)
}
