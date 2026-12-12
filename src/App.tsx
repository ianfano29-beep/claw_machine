import { useEffect, useMemo, useState } from 'react'
import type { AxisKey, AxisStatus } from './api'
import { useHoist } from './useHoist'
import Visualizer from './Visualizer'

const KEYS: AxisKey[] = ['x', 'y', 'z']
const NAMES: Record<AxisKey, string> = { x: 'X axis', y: 'Y axis', z: 'Z axis' }
const HINTS: Record<AxisKey, string> = { x: 'left / right', y: 'front / back', z: 'hoist up / down' }
const SPEED_PRESETS = [35, 60, 85, 100]

const FALLBACK: AxisStatus[] = KEYS.map((key) => ({
  key,
  enabled: false,
  position: 0,
  target: 0,
  moving: false,
  max: 12,
  fault: '',
}))

export default function App() {
  const { ip, setIp, status, connected, isScanning, discoverEsp32, log, move, stop, zero } = useHoist()
  const axes = status?.axes ?? FALLBACK
  const [values, setValues] = useState<Record<AxisKey, string>>({ x: '', y: '', z: '' })
  const [speed, setSpeed] = useState(60)
  const [ipDraft, setIpDraft] = useState(ip)

  useEffect(() => {
    setIpDraft(ip)
  }, [ip])

  const moving = connected && axes.some((a) => a.moving)
  const fault = axes.find((a) => a.fault)

  const errors = useMemo(() => {
    const e: Partial<Record<AxisKey, string>> = {}
    for (const a of axes) {
      const raw = values[a.key].trim()
      if (!raw || !a.enabled) continue
      const n = Number(raw)
      if (!Number.isFinite(n)) e[a.key] = 'Enter a number'
      else if (n < 0 || n > a.max) e[a.key] = `Use 0–${a.max} rot`
    }
    return e
  }, [axes, values])

  const toSend = axes.filter((a) => a.enabled && values[a.key].trim() !== '')
  const canMove = connected && toSend.length > 0 && Object.keys(errors).length === 0

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canMove) return
    const targets: Partial<Record<AxisKey, number>> = {}
    for (const a of toSend) targets[a.key] = Number(values[a.key])
    move(targets, speed)
  }

  const statusLabel = isScanning ? 'Searching...' : !connected ? 'Offline' : fault ? 'Fault' : moving ? 'Moving' : 'Ready'
  const statusColor = isScanning
    ? 'bg-moving animate-pulse'
    : !connected
      ? 'bg-muted'
      : fault
        ? 'bg-stop'
        : moving
          ? 'bg-moving animate-pulse'
          : 'bg-ok'

  const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink lg:h-screen lg:overflow-hidden">
      {/* Top Command Bar */}
      <header className="shrink-0 border-b border-line bg-panel">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-lg border border-brand/40 bg-brand/15 text-xs font-bold tracking-tight text-brand">
              XYZ
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight tracking-tight">Claw gantry controller</h1>
              <p className="text-[11px] text-muted">3-axis motion &amp; hoist telemetry</p>
            </div>
            <span
              className="ml-1 flex items-center gap-2 rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
              role="status"
            >
              <span className={`size-2 rounded-full ${statusColor}`} />
              {statusLabel}
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              setIp(ipDraft.trim())
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <label htmlFor="ip" className="text-xs font-medium uppercase tracking-wider text-muted">
              ESP32 address
            </label>
            <input
              id="ip"
              value={ipDraft}
              onChange={(e) => setIpDraft(e.target.value)}
              placeholder="e.g. claw.local"
              className={`tnum w-36 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink placeholder:text-muted/60 ${focusRing}`}
            />
            <button
              type="submit"
              className={`rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-brand/60 hover:bg-canvas ${focusRing}`}
            >
              Connect
            </button>
            <button
              type="button"
              onClick={discoverEsp32}
              disabled={isScanning}
              className={`rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-50 ${focusRing}`}
              title="Automatically find ESP32 on the network"
            >
              {isScanning ? 'Searching...' : 'Auto-detect'}
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 px-4 py-3 lg:min-h-0">
        {fault && (
          <div className="shrink-0 rounded-lg border border-stop/50 bg-stop/15 px-3.5 py-2 text-xs text-ink" role="alert">
            <strong className="text-stop">{fault.key.toUpperCase()} axis fault:</strong> {fault.fault}. Check the motor and encoder wiring, then move again.
          </div>
        )}

        {/* Top Row: Live Gantry Viewport + Activity Console */}
        <div className="grid flex-1 gap-3 lg:min-h-0 lg:grid-cols-12">
          <section className="flex flex-col rounded-xl border border-line bg-panel p-3.5 lg:col-span-7 lg:min-h-0">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">Claw position</h2>
                <p className="text-[11px] text-muted">
                  Top view on the left, hoist depth on the right. Dashed marker shows target.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {axes.map((a) => (
                  <div
                    key={a.key}
                    className="tnum rounded-md border border-line bg-surface px-2 py-0.5 text-xs"
                  >
                    <span className="font-semibold uppercase text-muted">{a.key} </span>
                    <span className="font-semibold text-ink">{a.position.toFixed(2)}</span>
                    <span className="text-muted"> rot</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex flex-1 items-center justify-center lg:min-h-0">
              <Visualizer axes={axes} />
            </div>
          </section>

          <section className="flex flex-col rounded-xl border border-line bg-panel p-3.5 lg:col-span-5 lg:min-h-0">
            <div className="flex shrink-0 items-center justify-between">
              <h2 className="text-sm font-semibold">Activity</h2>
              <span className="tnum text-xs text-muted">{log.length} events</span>
            </div>
            {log.length === 0 ? (
              <div className="mt-2 flex flex-1 items-center justify-center rounded-lg border border-dashed border-line bg-surface/60 p-4 text-center text-xs text-muted">
                Commands and motor results will appear here.
              </div>
            ) : (
              <ul className="mt-2 flex-1 divide-y divide-line/60 overflow-y-auto rounded-lg border border-line bg-surface px-3 text-xs lg:min-h-0">
                {log.map((l) => (
                  <li key={l.id} className="flex items-baseline gap-2.5 py-1.5">
                    <span className="tnum shrink-0 text-[11px] text-muted">{l.time}</span>
                    <span
                      className={
                        l.kind === 'error'
                          ? 'text-stop'
                          : l.kind === 'ok'
                            ? 'text-ok'
                            : 'text-ink'
                      }
                    >
                      {l.text}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Bottom Row: 3-Axis Control Deck */}
        <section className="shrink-0 rounded-xl border border-line bg-panel p-3.5">
          <form onSubmit={onSubmit} className="space-y-3">
            <div className="grid gap-3 md:grid-cols-3">
              {axes.map((a) => {
                const pct = a.max > 0 ? Math.min(100, Math.max(0, (a.position / a.max) * 100)) : 0
                const disabled = !connected || !a.enabled
                return (
                  <div
                    key={a.key}
                    className={`flex flex-col justify-between rounded-lg border p-3 transition-colors ${
                      a.enabled ? 'border-line bg-surface' : 'border-line/60 bg-surface/40 opacity-75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor={`axis-${a.key}`} className="flex items-center gap-2 text-xs font-semibold">
                          <span className="inline-flex size-5 items-center justify-center rounded bg-brand/15 text-[11px] font-bold uppercase text-brand">
                            {a.key}
                          </span>
                          <span>{NAMES[a.key]}</span>
                          <span className="font-normal text-muted">{HINTS[a.key]}</span>
                        </label>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            a.moving
                              ? 'bg-moving/20 text-moving'
                              : a.enabled
                                ? 'bg-ok/15 text-ok'
                                : 'bg-line/50 text-muted'
                          }`}
                        >
                          {a.moving ? 'Moving' : a.enabled ? 'Enabled' : 'No motor'}
                        </span>
                      </div>

                      {/* Live position + progress bar */}
                      <div className="mt-2 flex items-baseline justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-muted">Now</span>
                        <span className="tnum text-base font-semibold text-ink">
                          {a.position.toFixed(2)} <span className="text-[11px] font-normal text-muted">rot</span>
                        </span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-canvas">
                        <div
                          className="h-full rounded-full bg-brand transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {/* Target input */}
                      <div className="relative mt-2.5">
                        <input
                          id={`axis-${a.key}`}
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min={0}
                          max={a.max}
                          value={values[a.key]}
                          onChange={(e) => setValues((v) => ({ ...v, [a.key]: e.target.value }))}
                          disabled={disabled}
                          aria-invalid={Boolean(errors[a.key])}
                          placeholder={!connected ? 'Offline' : a.enabled ? `0 to ${a.max}` : 'No motor wired'}
                          className={`tnum w-full rounded-md border border-line bg-canvas px-2.5 py-1.5 pr-10 text-sm text-ink placeholder:text-muted/60 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-stop ${focusRing}`}
                        />
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted">
                          rot
                        </span>
                      </div>
                      {errors[a.key] && <p className="mt-1 text-[11px] text-stop">{errors[a.key]}</p>}
                    </div>

                    {/* Quick-fill helpers */}
                    <div className="mt-2 flex items-center gap-1.5">
                      {[
                        { label: '0', val: '0' },
                        { label: 'Mid', val: String(Number((a.max / 2).toFixed(1))) },
                        { label: 'Max', val: String(a.max) },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          disabled={disabled}
                          onClick={() => setValues((v) => ({ ...v, [a.key]: preset.val }))}
                          className={`rounded border border-line bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted hover:border-brand/60 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
                        >
                          {preset.label}
                        </button>
                      ))}
                      {values[a.key] !== '' && (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => setValues((v) => ({ ...v, [a.key]: '' }))}
                          className={`ml-auto rounded px-1.5 py-0.5 text-[11px] text-muted hover:text-ink ${focusRing}`}
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Motion Execution Bar */}
            <div className="flex flex-col gap-3 rounded-lg border border-line bg-surface px-3.5 py-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-3 lg:max-w-lg">
                <label htmlFor="speed" className="text-xs font-semibold">
                  Speed
                </label>
                <input
                  id="speed"
                  type="range"
                  min={30}
                  max={100}
                  step={5}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className={`min-w-32 flex-1 accent-brand ${focusRing}`}
                />
                <div className="flex items-center gap-1">
                  {SPEED_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSpeed(p)}
                      className={`tnum rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
                        speed === p
                          ? 'bg-brand text-white'
                          : 'border border-line bg-canvas text-muted hover:text-ink'
                      } ${focusRing}`}
                    >
                      {p}%
                    </button>
                  ))}
                  <span className="tnum ml-1 w-9 text-right text-xs font-semibold text-brand">{speed}%</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={!canMove}
                  className={`rounded-md bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
                >
                  Move to position
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Set the current position as 0 for every axis?')) zero('all')
                  }}
                  disabled={!connected || moving}
                  className={`rounded-md border border-line bg-canvas px-3 py-2 text-xs font-medium hover:border-brand/60 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
                >
                  Set home here
                </button>
                <button
                  type="button"
                  onClick={() => stop()}
                  disabled={!connected}
                  className={`rounded-md bg-stop px-4 py-2 text-xs font-bold text-white hover:bg-stop-dark disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
                >
                  Stop all motors
                </button>
              </div>
            </div>
          </form>
        </section>
      </main>
    </div>
  )
}
