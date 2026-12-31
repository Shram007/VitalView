import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { askChart } from './ask.ts'
import { buildBriefing, speakingSeconds } from './briefing.ts'
import { allergyMatches, bloodPressureIsAbove, findChecks, labStatus } from './checks.ts'
import type { PatientRecord } from './types.ts'
import { shortDate, spoken } from './words.ts'

const patients: PatientRecord[] = JSON.parse(readFileSync(new URL('../../../data/patients.json', import.meta.url), 'utf8'))
const medicines = [...new Set(patients.flatMap((each) => each.medications.map((medicine) => medicine.name)))]
const named = (name: string) => patients.find((each) => each.demographics.name === name)!
const john = named('John Smith')
const ask = (question: string, record = john) => {
  const answer = askChart(question, record, medicines)
  return { kind: answer.kind, text: answer.lines.map((each) => each.text).join(' ') }
}

test('lab results are compared with the range printed beside them', () => {
  const cases: [string, string, string][] = [
    ['7.2%', '<7%', 'outside'],
    ['195 mg/dL', '<200 mg/dL', 'inside'],
    ['1.3 mg/dL', '0.7-1.3 mg/dL', 'inside'],
    ['285 pg/mL', '300-900 pg/mL', 'outside'],
    ['-1.2', '>-1.0', 'outside'],
    ['35%', '>55%', 'outside'],
    ['18/30', '24-30', 'outside'],
    ['1:320 (speckled)', '<1:80', 'outside'],
    ['1:40', '<1:80', 'inside'],
    ['<0.2 ng/mL', '<0.2 ng/mL', 'inside'],
    ['Normal', 'Normal', 'inside'],
    ['Positive for grass, ragweed', 'Negative', 'outside'],
    ['Mild gastritis', 'Normal', 'outside'],
    ['pending', '<7%', 'unknown'],
    ['7.2%', 'see note', 'unknown'],
  ]
  for (const [result, normalRange, expected] of cases) {
    assert.equal(labStatus({ result, normalRange }), expected, `${result} against ${normalRange}`)
  }
})

test('every lab in the sample charts can be compared', () => {
  for (const { labResults } of patients) for (const lab of labResults) assert.notEqual(labStatus(lab), 'unknown', lab.test)
})

test('blood pressure is flagged when either number reaches the line', () => {
  assert.equal(bloodPressureIsAbove('129/79'), false)
  assert.equal(bloodPressureIsAbove('130/70'), true)
  assert.equal(bloodPressureIsAbove('118/80'), true)
})

test('an allergy is matched to a medicine of the same class, and to nothing else', () => {
  assert.deepEqual(allergyMatches(named('Kevin Anderson')), [{ allergy: 'Aspirin', medicines: ['Ibuprofen', 'Naproxen'] }])
  assert.deepEqual(allergyMatches(john), [])
  // A sulfa allergy with furosemide is debated, so it is left to the doctor.
  assert.deepEqual(allergyMatches(named('Christopher Garcia')), [])
})

test('a briefing describes the chart it was given', () => {
  assert.deepEqual(buildBriefing(john).map((each) => each.text), [
    'John Smith, 44, male.',
    'Here for: tingling sensation in feet.',
    "Blood pressure was 142/88 on Jan 15, 2024. It's flagged when either number reaches 130/80.",
    "HbA1c was 7.2% on Jan 10, 2024. The chart's range is under 7%.",
    'Medicines: Lisinopril 10mg daily and Metformin 500mg twice daily.',
    'Allergies: penicillin and shellfish.',
    'Last visit: Jan 1, 2024 with Dr. Johnson, hypertension. Medication adjustment.',
    'In range: Cholesterol.',
  ])
})

test('no two patients share a briefing, and each says its own name, medicines and allergies', () => {
  const texts = patients.map((record) => {
    const text = buildBriefing(record).map((each) => each.text).join(' ')
    assert.ok(text.startsWith(record.demographics.name))
    for (const { name } of record.medications) assert.ok(text.includes(name), name)
    for (const check of findChecks(record)) if (check.source === 'labs') assert.ok(text.includes("The chart's range is"))
    return text
  })
  assert.equal(new Set(texts).size, patients.length)
})

test('every briefing takes a minute or less to say, and names its source', () => {
  for (const record of patients) {
    const lines = buildBriefing(record)
    assert.ok(speakingSeconds(lines) <= 60, `${record.demographics.name}: ${speakingSeconds(lines)}s`)
    assert.ok(lines.every((each) => each.source))
    assert.equal(new Set(lines.map((each) => each.id)).size, lines.length)
  }
})

test('every number in a briefing is a number in the chart', () => {
  for (const record of patients) {
    const chart = JSON.stringify(record) + ' 130/80 '
    const numbers = new Set((chart.match(/\d+(\.\d+)?/g) ?? []).map(Number))
    for (const { text } of buildBriefing(record)) {
      for (const number of text.match(/\d+(\.\d+)?/g) ?? []) assert.ok(numbers.has(Number(number)), `${number} in "${text}"`)
    }
  }
})

<<<<<<< HEAD
=======
test('a line about blood pressure alone points to the vitals', () => {
  const inside = buildBriefing(named('Maria Rodriguez')).at(-1)!
  assert.deepEqual([inside.text, inside.source], ['In range: blood pressure at 118/76.', 'vitals'])
  assert.equal(buildBriefing(john).at(-1)!.source, 'labs')
})

>>>>>>> feat/working-demo
test('units, dates and abbreviations are spelled out for the voice', () => {
  assert.equal(spoken('LDL was 145 mg/dL on Jan 20, 2024.'), 'LDL was 145 milligrams per deciliter on January 20, 2024.')
  assert.equal(spoken('T-score was -1.2. Take 10mg.'), 'T-score was minus 1.2. Take 10 milligrams.')
  assert.equal(spoken('Mini-Mental State Exam was 18/30'), 'Mini-Mental State Exam was 18 out of 30')
  for (const record of patients) for (const { say } of buildBriefing(record)) assert.doesNotMatch(say, /[%<>²]|\w\/\w|\d(mg|mcg)\b/)
})

test('chart dates do not slip a day in American time zones', () => {
  assert.equal(shortDate('2024-01-01'), 'Jan 1, 2024')
})

test('questions are answered from the chart', () => {
  assert.match(ask('What was the last A1c?').text, /HbA1c was 7\.2%/)
  assert.match(ask("What's out of range?").text, /142\/88.*7\.2%/)
  assert.match(ask('is his blood pressure high').text, /^Blood pressure was 142\/88/)
  assert.match(ask('What medications is he taking?').text, /Lisinopril 10mg daily and Metformin/)
  assert.match(ask('what is she on').text, /Lisinopril/)
  assert.match(ask('is he on metformin').text, /^Metformin 500mg twice daily, prescribed Dec 15, 2023\.$/)
  assert.match(ask('Any allergies?').text, /penicillin and shellfish/)
  assert.match(ask('allergic to any medicines?').text, /penicillin and shellfish/)
  assert.match(ask('Is he allergic to penicillin?').text, /^Yes, penicillin/)
  assert.match(ask('When was the last visit?').text, /Jan 1, 2024 with Dr\. Johnson/)
  assert.match(ask('why is he here').text, /tingling/)
  assert.match(ask('date of birth').text, /March 15, 1979/)
  assert.match(ask('show me the labs').text, /HbA1c.*Cholesterol/)
  assert.match(ask('Any allergies?', named('Kevin Anderson')).text, /aspirin.*Ibuprofen and Naproxen are on the medicine list/)
  assert.ok(ask('summarize this patient').text.startsWith('John Smith, 44'))
})

test('what the chart does not say is reported as missing, not guessed', () => {
  assert.deepEqual(ask('is he on warfarin?'), { kind: 'missing', text: "Warfarin isn't on the medicine list." })
  assert.deepEqual(ask('is he taking insulin'), { kind: 'missing', text: "Insulin isn't on the medicine list." })
  assert.deepEqual(ask('thyroid results?'), { kind: 'missing', text: "There's no thyroid result on this chart." })
  assert.match(ask('allergic to latex?').text, /^Latex isn't on the allergy list\. Allergies: penicillin/)
})

test('questions about what to do are handed back to the doctor', () => {
  for (const question of ['Should I increase the metformin?', 'What dose would you recommend?', 'what is causing the tingling', 'is it safe to add ibuprofen']) {
    assert.equal(ask(question).kind, 'advice', question)
  }
})

test('anything else gets a list of what can be asked', () => {
  for (const question of ['', '???', 'sing me a song']) assert.equal(ask(question).kind, 'unclear', question)
})
