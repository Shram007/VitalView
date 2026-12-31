// The optional FastAPI backend. The public demo is built without it and makes none of these calls.

export interface Backend { ai: string | null; voice: boolean }

export const usesBackend = import.meta.env.VITE_BACKEND === '1'

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(path, init)
  if (response.ok) return response
  const problem = await response.json().catch(() => null)
  throw new Error(typeof problem?.detail === 'string' ? problem.detail : `The backend answered ${response.status}.`)
}

const post = (path: string, body?: unknown) =>
  request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) })

export const getBackend = async (): Promise<Backend> => (await request('/api/health')).json()

export async function writeAiBriefing(mrn: string): Promise<string[]> {
  const { sentences } = await (await post(`/api/users/${encodeURIComponent(mrn)}/briefing`)).json()
  return sentences
}

export const makeAudio = async (text: string): Promise<Blob> => (await post('/api/speech', { text })).blob()
