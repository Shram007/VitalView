import type { ReactNode } from 'react'
import { bloodPressureIsAbove, labStatus } from '../chart/checks'
import type { PatientRecord, Source } from '../chart/types'
import { SOURCE_NAMES } from '../chart/types'
import { lowerFirst, shortDate } from '../chart/words'

export const sectionId = (source: Source) => `chart-${source}`

function Section({ source, shown, note, children }: { source: Source; shown: Source | null; note?: string; children: ReactNode }) {
  return (
    <section id={sectionId(source)} tabIndex={-1} className={shown === source ? 'chart-section chart-section-shown' : 'chart-section'}>
      <h3>{SOURCE_NAMES[source]}{note && <span className="muted"> {note}</span>}</h3>
      {children}
    </section>
  )
}

const Field = ({ label, children, flagged }: { label: string; children: ReactNode; flagged?: boolean }) => (
  <div className="field">
    <dt>{label}</dt>
    <dd className={flagged ? 'flagged' : undefined}>{children}{flagged && <span className="flag">To check</span>}</dd>
  </div>
)

export default function Chart({ record, shown }: { record: PatientRecord; shown: Source | null }) {
  const { demographics, vitals, medications, allergies, labResults, pastVisits, chief_complaint } = record
  return (
    <section className="panel" aria-labelledby="chart-title">
      <h2 id="chart-title">Chart</h2>

      <Section source="reason" shown={shown}><p>{chief_complaint ?? 'No reason given'}</p></Section>

      <Section source="vitals" shown={shown} note={shortDate(vitals.lastUpdated)}>
        <dl className="fields">
          <Field label="Blood pressure" flagged={bloodPressureIsAbove(vitals.bloodPressure)}>{vitals.bloodPressure}</Field>
          <Field label="Heart rate">{vitals.heartRate} bpm</Field>
          <Field label="Temperature">{vitals.temperature}°F</Field>
          <Field label="Weight">{vitals.weight} lbs</Field>
          <Field label="Height">{Math.floor(vitals.height / 12)}′ {vitals.height % 12}″</Field>
        </dl>
      </Section>

      <Section source="labs" shown={shown}>
        <ul className="rows">
          {labResults.map((lab) => {
            const outside = labStatus(lab) === 'outside'
            return (
              <li key={`${lab.test}-${lab.date}`}>
                <span className="row-name">{lab.test}{outside && <span className="flag">To check</span>}</span>
                <span className={outside ? 'row-value flagged' : 'row-value'}>{lab.result}</span>
                <span className="row-detail">{shortDate(lab.date)}. Range: {lowerFirst(lab.normalRange)}</span>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section source="medicines" shown={shown}>
        <ul className="rows">
          {medications.map((medicine) => (
            <li key={medicine.name}>
              <span className="row-name">{medicine.name}</span>
              <span className="row-value">{medicine.dosage}</span>
              <span className="row-detail">{medicine.frequency}. Prescribed {shortDate(medicine.prescribedDate)}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section source="allergies" shown={shown}><p>{allergies.join(', ')}</p></Section>

      <Section source="visits" shown={shown}>
        <ul className="rows">
          {pastVisits.map((visit) => (
            <li key={visit.date}>
              <span className="row-name">{visit.diagnosis}</span>
              <span className="row-value">{shortDate(visit.date)}</span>
              <span className="row-detail">{visit.treatment}. {visit.provider}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section source="details" shown={shown}>
        <dl className="fields">
          <Field label="Born">{shortDate(demographics.dob)}</Field>
          <Field label="Record number">{demographics.mrn}</Field>
          <Field label="Phone">{demographics.phone}</Field>
          <Field label="Address">{demographics.address}</Field>
        </dl>
      </Section>
    </section>
  )
}
