export type AxisKey = 'x' | 'y' | 'z'

export interface AxisStatus {
  key: AxisKey
  enabled: boolean
  position: number // inches
  target: number // inches
  moving: boolean
  max: number // inches of allowed travel
  fault: string
}

export interface Status {
  axes: AxisStatus[]
}

const TIMEOUT_MS = 1500

export function buildUrl(ip: string, path: string): string {
  const clean = ip.trim().replace(/\/+$/, '')
  // If running directly on the ESP32 or no IP provided, use relative URL
  if (!clean || (typeof window !== 'undefined' && (clean === window.location.host || clean === window.location.hostname))) {
    return path
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return `${clean}${path}`
  }
  return `http://${clean}${path}`
}

async function request<T>(ip: string, path: string, timeoutMs = TIMEOUT_MS): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const url = buildUrl(ip, path)
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`)
    return data as T
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('The ESP32 did not respond')
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export async function probeHost(ip: string): Promise<boolean> {
  try {
    await request<Status>(ip, '/api/status', 800)
    return true
  } catch {
    return false
  }
}

export const getStatus = (ip: string) => request<Status>(ip, '/api/status')

export function moveTo(ip: string, targets: Partial<Record<AxisKey, number>>, speed: number) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(targets)) q.set(k, String(v))
  q.set('speed', String(speed))
  return request<{ ok: boolean }>(ip, `/api/move?${q.toString()}`)
}

export const stopAll = (ip: string) => request<{ ok: boolean }>(ip, '/api/stop')

export const setZero = (ip: string, axis: AxisKey | 'all') =>
  request<{ ok: boolean }>(ip, `/api/zero?axis=${axis}`)
