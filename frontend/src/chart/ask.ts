import {
  allergiesLine, allergyMatchLines, bloodPressureLine, buildBriefing, labLine, medicinesLine, outsideRangeLines,
  reasonLine, visitLines, whoLine,
} from './briefing.ts'
import type { Line, PatientRecord } from './types.ts'
import { joinWords, longDate, lowerFirst, shortDate, spoken } from './words.ts'

export interface Answer { kind: 'found' | 'missing' | 'advice' | 'unclear'; lines: Line[] }

export const EXAMPLE_QUESTIONS = ["What's out of range?", 'Any allergies?', 'What was the last A1c?', 'When was the last visit?']

const plain = (id: string, text: string, source?: Line['source']): Line => ({ id, text, say: spoken(text), source })
const found = (...lines: Line[]): Answer => ({ kind: 'found', lines })
const missing = (text: string, source: Line['source']): Answer => ({ kind: 'missing', lines: [plain('missing', text, source)] })

// How people ask for a lab, and how the charts name it.
const LAB_WORDS: { asked: RegExp; name: string; tests: RegExp }[] = [
  { asked: /\b(hb ?a1c|a1c|hemoglobin a1c|blood sugar|sugar|glucose)\b/, name: 'blood sugar', tests: /hba1c|glucose/i },
  { asked: /\bldl\b/, name: 'LDL', tests: /ldl/i },
  { asked: /\bhdl\b/, name: 'HDL', tests: /hdl/i },
  { asked: /\b(cholesterol|lipids?)\b/, name: 'cholesterol', tests: /cholesterol|lipid/i },
  { asked: /\b(kidneys?|renal|creatinine|egfr|microalbumin)\b/, name: 'kidney', tests: /creatinine|egfr|microalbumin/i },
  { asked: /\b(thyroid|tsh|t4)\b/, name: 'thyroid', tests: /tsh|t4|thyro/i },
  { asked: /\b(heart failure|bnp|troponin|ejection fraction)\b/, name: 'heart', tests: /bnp|troponin|ejection/i },
  { asked: /\b(liver)\b/, name: 'liver', tests: /liver/i },
  { asked: /\b(blood count|cbc|h?emoglobin|iron|ferritin)\b/, name: 'blood count', tests: /blood count|cbc|hemoglobin|ferritin/i },
  { asked: /\b(potassium|sodium|electrolytes?)\b/, name: 'electrolyte', tests: /electrolyte|metabolic/i },
  { asked: /\b(inr)\b/, name: 'INR', tests: /inr/i },
  { asked: /\b(psa)\b/, name: 'PSA', tests: /psa/i },
  { asked: /\b(b ?12)\b/, name: 'vitamin B12', tests: /b12/i },
  { asked: /\bvitamin d\b(?!3)/, name: 'vitamin D', tests: /vitamin d/i },
  { asked: /\b(mri|x ?ray|imaging|scan)\b/, name: 'imaging', tests: /mri|x-ray/i },
]

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const mentions = (question: string, name: string) => new RegExp(`\\b${escape(name.toLowerCase())}\\b`).test(question)

// First words that mean something else on their own, as in "Birth Control Pills".
const NOT_A_DRUG = /^(birth|vitamin|calcium|iron|folic|prenatal)$/i

/** The medicine a question names, as far as it names it: "insulin" for "Insulin Glargine". */
function findDrug(question: string, names: string[]): string | undefined {
  const whole = names.find((name) => mentions(question, name))
  return whole ?? names.map((name) => name.split(' ')[0]).find((word) => !NOT_A_DRUG.test(word) && mentions(question, word))
}

/**
 * Answers a typed or spoken question from one chart, by fixed rules.
 * It reads back what is written there. It does not reason about care, and says so when asked to.
 */
export function askChart(asked: string, record: PatientRecord, knownMedicines: string[] = []): Answer {
  const question = asked.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9/ ]+/g, ' ').replace(/\s+/g, ' ').trim()
  const has = (pattern: RegExp) => pattern.test(question)
  const { demographics, vitals, labResults, medications, allergies } = record

  if (!question) return unclear()

  if (has(/\b(should|recommend\w*|advise|suggest\w*|prescribe\b|diagnose|treat\b|increase|decrease|safe|likely|cause[sd]?|causing|risk)\b/) ||
      has(/\bwhat (dose|treatment) (do|would|can)\b/)) {
    return {
      kind: 'advice',
      lines: [plain('advice', "That's a clinical decision, so it's yours. I only read back what's written on this chart.")],
    }
  }

  if (has(/\b(summar\w*|brief\w*|overview|catch me up|run ?down|tell me about (the|this|him|her|them)( patient)?$)/)) {
    return found(...buildBriefing(record))
  }

  if (has(/\ballerg\w*|\breact(s|ion)?\b/)) {
    const about = question.match(/\ballergic to ([a-z ]+)/)?.[1].replace(/\b(any|a|the|anything|what|medic\w*|drugs?|foods?)\b/g, '').trim()
    if (about) {
      const listed = allergies.find((allergy) => allergy.toLowerCase().includes(about.replace(/s$/, '')))
      if (listed) return found(plain('allergy', `Yes, ${lowerFirst(listed)} is on the allergy list.`, 'allergies'))
      return { kind: 'missing', lines: [plain('missing', `${about.charAt(0).toUpperCase()}${about.slice(1)} isn't on the allergy list.`, 'allergies'), allergiesLine(record)] }
    }
    return found(allergiesLine(record), ...allergyMatchLines(record))
  }

  const lab = LAB_WORDS.find((each) => each.asked.test(question))
  if (lab) {
    const results = labResults.filter((each) => lab.tests.test(each.test))
    return results.length ? found(...results.map(labLine)) : missing(`There's no ${lab.name} result on this chart.`, 'labs')
  }

  const drug = findDrug(question, [...medications.map((each) => each.name), ...knownMedicines])
  if (drug) {
    const taken = medications.filter((each) => each.name.toLowerCase().startsWith(drug.toLowerCase()))
    if (!taken.length) return missing(`${drug} isn't on the medicine list.`, 'medicines')
    return found(...taken.map((each) => plain(
      `medicine-${each.name}`,
      `${each.name} ${each.dosage} ${lowerFirst(each.frequency)}, prescribed ${shortDate(each.prescribedDate)}.`,
      'medicines',
    )))
  }

  if (has(/\b(blood pressure|bp)\b/)) return found(bloodPressureLine(record))
  if (has(/\b(heart rate|pulse)\b/)) return found(plain('pulse', `Heart rate was ${vitals.heartRate} bpm on ${shortDate(vitals.lastUpdated)}.`, 'vitals'))
  if (has(/\b(temperature|temp|fever)\b/)) return found(plain('temperature', `Temperature was ${vitals.temperature}°F on ${shortDate(vitals.lastUpdated)}.`, 'vitals'))
  if (has(/\b(weigh\w*|height|tall)\b/)) return found(plain('size', `${vitals.weight} lbs and ${vitals.height} inches on ${shortDate(vitals.lastUpdated)}.`, 'vitals'))
  if (has(/\bvitals?\b/)) {
    return found(bloodPressureLine(record), plain('vitals', `Heart rate ${vitals.heartRate} bpm, temperature ${vitals.temperature}°F, ${vitals.weight} lbs.`, 'vitals'))
  }

  if (has(/\b(out of (the )?range|outside|abnormal|flag\w*|concern\w*|worr\w*|critical|stands? out|need(s)? checking|to check|attention|high|low)\b/)) {
    const lines = outsideRangeLines(record)
    return lines.length ? found(...lines) : found(plain('none', 'Nothing on this chart is outside its range.', 'labs'))
  }

  if (has(/\b(labs?|tests?|results?|blood ?work)\b/)) return found(...labResults.map(labLine))
  if (has(/\b(medic\w*|meds?|drugs?|pills?|prescri\w*|taking|takes?|(he|she|they) on)\b/)) return found(medicinesLine(record))
  if (has(/\b(visits?|seen|history|diagnos\w*|past|previous\w*|last time|conditions?)\b/)) return found(...visitLines(record))
  if (has(/\b(why|reason|complain\w*|here|brings?|brought|symptoms?|today)\b/)) return found(reasonLine(record))
  if (has(/\b(dob|birth\w*|born)\b/)) return found(plain('dob', `Born ${longDate(demographics.dob)}.`, 'details'))
  if (has(/\b(age|old|name|who|gender|sex|male|female)\b/)) return found(whoLine(record))

  return unclear()
}

function unclear(): Answer {
  return {
    kind: 'unclear',
    lines: [plain('unclear', `I didn't get that. I can read back ${joinWords(['medicines', 'allergies', 'labs', 'vitals', 'past visits'])}, or what's out of range.`)],
  }
}
