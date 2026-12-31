import { useSyncExternalStore } from 'react'

// The patient is in the part of the address after "#", so the demo runs from any folder on any static host.
const subscribe = (changed: () => void) => {
  window.addEventListener('hashchange', changed)
  return () => window.removeEventListener('hashchange', changed)
}

export const patientLink = (mrn: string) => `#/patient/${encodeURIComponent(mrn)}`

export function useOpenPatient(): string | null {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const mrn = hash.match(/^#\/patient\/(.+)$/)?.[1]
  return mrn ? decodeURIComponent(mrn) : null
}
