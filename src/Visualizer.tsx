import type { AxisStatus } from './api'

const FLOOR_X = 42
const FLOOR_Y = 28
const FLOOR_W = 340
const FLOOR_H = 220
const GAUGE_X = 432

const frac = (a: AxisStatus, v: number) => (a.max > 0 ? Math.min(1, Math.max(0, v / a.max)) : 0)
const glide = { transition: 'transform 350ms linear, height 350ms linear' }

export default function Visualizer({ axes }: { axes: AxisStatus[] }) {
  const [x, y, z] = axes
  const cx = FLOOR_X + frac(x, x.position) * FLOOR_W
  const cy = FLOOR_Y + frac(y, y.position) * FLOOR_H
  const tx = FLOOR_X + frac(x, x.target) * FLOOR_W
  const ty = FLOOR_Y + frac(y, y.target) * FLOOR_H
  const showTarget = Math.abs(x.target - x.position) > 0.05 || Math.abs(y.target - y.position) > 0.05
  const zPos = frac(z, z.position) * FLOOR_H
  const zTarget = frac(z, z.target) * FLOOR_H
  const grid = [1, 2, 3]

  return (
    <svg
      viewBox="0 0 485 288"
      role="img"
      aria-label={`Claw at X ${x.position.toFixed(2)}, Y ${y.position.toFixed(2)}, Z ${z.position.toFixed(2)} rotations`}
      className="h-full w-full max-h-full select-none"
    >
      {/* Cabinet floor */}
      <rect
        x={FLOOR_X}
        y={FLOOR_Y}
        width={FLOOR_W}
        height={FLOOR_H}
        rx="6"
        className="fill-surface stroke-line"
        strokeWidth="1.5"
      />
      {grid.map((i) => (
        <g key={i} className="stroke-line" strokeWidth="1" strokeDasharray="3 4" opacity="0.75">
          <line x1={FLOOR_X + (FLOOR_W / 4) * i} y1={FLOOR_Y} x2={FLOOR_X + (FLOOR_W / 4) * i} y2={FLOOR_Y + FLOOR_H} />
          <line x1={FLOOR_X} y1={FLOOR_Y + (FLOOR_H / 4) * i} x2={FLOOR_X + FLOOR_W} y2={FLOOR_Y + (FLOOR_H / 4) * i} />
        </g>
      ))}

      {/* Home corner marker */}
      <circle cx={FLOOR_X} cy={FLOOR_Y} r="3.5" className="fill-muted" />
      <text x={FLOOR_X + 8} y={FLOOR_Y + 16} className="fill-muted" fontSize="11" fontWeight="600">
        HOME (0, 0)
      </text>

      {/* Axis labels */}
      <text x={FLOOR_X + FLOOR_W / 2} y={FLOOR_Y + FLOOR_H + 22} textAnchor="middle" className="fill-muted" fontSize="11">
        X: 0 – {x.max} rot
      </text>
      <text
        x={16}
        y={FLOOR_Y + FLOOR_H / 2}
        textAnchor="middle"
        transform={`rotate(-90 16 ${FLOOR_Y + FLOOR_H / 2})`}
        className="fill-muted"
        fontSize="11"
      >
        Y: 0 – {y.max} rot
      </text>

      {/* Path vector & target marker */}
      {showTarget && (
        <>
          <line
            x1={cx}
            y1={cy}
            x2={tx}
            y2={ty}
            className="stroke-moving"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            opacity="0.75"
          />
          <g style={{ transform: `translate(${tx}px, ${ty}px)` }}>
            <circle r="13" fill="none" className="stroke-moving" strokeWidth="2" strokeDasharray="4 3" />
            <circle r="2.5" className="fill-moving" />
          </g>
        </>
      )}

      {/* Claw head */}
      <g style={{ transform: `translate(${cx}px, ${cy}px)`, ...glide }}>
        <line x1="-18" y1="0" x2="18" y2="0" className="stroke-brand" strokeWidth="1.5" opacity="0.85" />
        <line x1="0" y1="-18" x2="0" y2="18" className="stroke-brand" strokeWidth="1.5" opacity="0.85" />
        <circle r="12" fill="none" className="stroke-brand" strokeWidth="1.5" opacity="0.35" />
        <circle r="7" className="fill-brand" />
        <circle r="2.5" className="fill-white" />
      </g>

      {/* Z hoist gauge */}
      <text x={GAUGE_X + 6} y={FLOOR_Y - 10} textAnchor="middle" className="fill-muted" fontSize="11" fontWeight="600">
        Z HOIST
      </text>
      <rect x={GAUGE_X} y={FLOOR_Y} width="12" height={FLOOR_H} rx="6" className="fill-surface stroke-line" strokeWidth="1.5" />
      <rect x={GAUGE_X} y={FLOOR_Y} width="12" rx="6" className="fill-brand" style={{ height: zPos, ...glide }} />
      {Math.abs(z.target - z.position) > 0.05 && (
        <line
          x1={GAUGE_X - 7}
          x2={GAUGE_X + 19}
          y1={FLOOR_Y + zTarget}
          y2={FLOOR_Y + zTarget}
          className="stroke-moving"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
      )}
      <text x={GAUGE_X + 6} y={FLOOR_Y + FLOOR_H + 22} textAnchor="middle" className="fill-muted" fontSize="11">
        {z.max} rot
      </text>
    </svg>
  )
}
