import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from './api'
import type { AxisKey, Status } from './api'

const IP_KEY = 'claw-esp32-ip'
const DEFAULT_IP = 'claw.local'

function loadIp(): string {
  // If running directly on the ESP32 in a browser:
  if (
    typeof window !== 'undefined' &&
    window.location.hostname &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return window.location.host
  }
  try {
    const saved = localStorage.getItem(IP_KEY)
    if (saved && saved.trim()) return saved.trim()
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_IP
}

export interface LogEntry {
  id: number
  time: string
  text: string
  kind: 'info' | 'ok' | 'error'
}

export function useHoist() {
  const [ip, setIpState] = useState(loadIp)
  const [status, setStatus] = useState<Status | null>(null)
  const [connected, setConnected] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [log, setLog] = useState<LogEntry[]>([])
  const idRef = useRef(0)
  const prevRef = useRef<Status | null>(null)
  const wasConnected = useRef<boolean | null>(null)

  const addLog = useCallback((text: string, kind: LogEntry['kind'] = 'info') => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    setLog((l) => [{ id: ++idRef.current, time, text, kind }, ...l].slice(0, 30))
  }, [])

  useEffect(() => {
    let cancelled = false
    let inFlight = false

    const poll = async () => {
      if (inFlight) return
      inFlight = true
      try {
        const s = await api.getStatus(ip)
        if (cancelled) return
        setStatus(s)
        setConnected(true)
        if (wasConnected.current !== true) addLog(`Connected to ${ip || 'ESP32'}`, 'ok')
        wasConnected.current = true

        const prev = prevRef.current
        if (prev) {
          for (const a of s.axes) {
            const p = prev.axes.find((x) => x.key === a.key)
            if (p?.moving && !a.moving) {
              if (a.fault) addLog(`${a.key.toUpperCase()} stopped: ${a.fault}`, 'error')
              else if (Math.abs(a.position - a.target) <= 0.1)
                addLog(`${a.key.toUpperCase()} reached ${a.position.toFixed(2)} rot`, 'ok')
            }
          }
        }
        prevRef.current = s
      } catch {
        if (cancelled) return
        setConnected(false)
        if (wasConnected.current !== false) addLog(`No response from ${ip || 'ESP32'}`, 'error')
        wasConnected.current = false
      } finally {
        inFlight = false
      }
    }

    poll()
    const id = setInterval(poll, 400)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [ip, addLog])

  const setIp = useCallback((next: string) => {
    const clean = next.trim()
    try {
      if (clean) localStorage.setItem(IP_KEY, clean)
    } catch {
      /* storage unavailable, keep going */
    }
    wasConnected.current = null
    prevRef.current = null
    setStatus(null)
    setConnected(false)
    setIpState(clean)
  }, [])

  const discoverEsp32 = useCallback(async () => {
    setIsScanning(true)
    addLog('Scanning for ESP32 on network...', 'info')
    const candidates = [
      'claw.local',
      'esp32.local',
      '192.168.4.1',
      ...(typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? [window.location.host] : []),
      ip.trim(),
    ].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx)

    for (const candidate of candidates) {
      addLog(`Testing candidate: ${candidate}...`, 'info')
      const ok = await api.probeHost(candidate)
      if (ok) {
        setIp(candidate)
        addLog(`Found ESP32 at ${candidate}! Connected.`, 'ok')
        setIsScanning(false)
        return true
      }
    }

    addLog('Could not auto-find ESP32. Try entering its IP address manually.', 'error')
    setIsScanning(false)
    return false
  }, [ip, addLog, setIp])

  const move = useCallback(
    async (targets: Partial<Record<AxisKey, number>>, speed: number) => {
      const summary = Object.entries(targets)
        .map(([k, v]) => `${k.toUpperCase()} ${v}`)
        .join(', ')
      try {
        await api.moveTo(ip, targets, speed)
        addLog(`Moving to ${summary} rot at ${speed}% speed`)
      } catch (e) {
        addLog(e instanceof Error ? e.message : 'Move failed', 'error')
      }
    },
    [ip, addLog],
  )

  const stop = useCallback(async () => {
    try {
      await api.stopAll(ip)
      addLog('Stopped all motors')
    } catch (e) {
      addLog(e instanceof Error ? e.message : 'Stop failed', 'error')
    }
  }, [ip, addLog])

  const zero = useCallback(
    async (axis: AxisKey | 'all') => {
      try {
        await api.setZero(ip, axis)
        addLog('Current position set as zero', 'ok')
      } catch (e) {
        addLog(e instanceof Error ? e.message : 'Could not set zero', 'error')
      }
    },
    [ip, addLog],
  )

  return { ip, setIp, status, connected, isScanning, discoverEsp32, log, move, stop, zero }
}
