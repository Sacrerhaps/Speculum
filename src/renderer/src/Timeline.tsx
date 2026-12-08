import { useRef, useState } from 'react'
import { sceneAt, timelineX } from '../../four/placement'
import type { Pin } from '../../sample/types'
import { SCENE_COUNT } from '../../sample'
import type { Pending, Placed } from './types'

const W = 1000
const PAD = 40
const Y = 39
export const sceneX = (order: number): number => timelineX(order, SCENE_COUNT, W, PAD)

type Props = {
  n: number
  setN: (n: number) => void
  pins: Pin[]
  placed: Placed[]
  pending: Pending | null
  characterName: string
  onDrop: (factId: string, x: number, clientX: number, clientY: number) => void
}

export default function Timeline({ n, setN, pins, placed, pending, characterName, onDrop }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<{ factId: string; x: number } | null>(null)
  const [holding, setHolding] = useState(false)

  const viewX = (clientX: number) => {
    const r = svg.current!.getBoundingClientRect()
    return ((clientX - r.left) / r.width) * W
  }
  const nx = sceneX(n)

  return (
    <svg
      ref={svg}
      className="timeline"
      viewBox={`0 0 ${W} 100`}
      tabIndex={0}
      role="slider"
      aria-label={`${characterName}'s moment`}
      aria-valuemin={1}
      aria-valuemax={SCENE_COUNT}
      aria-valuenow={n}
      onPointerDown={(e) => {
        if (drag) return
        e.currentTarget.setPointerCapture(e.pointerId)
        setHolding(true)
        setN(sceneAt(viewX(e.clientX), SCENE_COUNT, W, PAD))
      }}
      onPointerMove={(e) => {
        if (drag) setDrag({ factId: drag.factId, x: Math.min(W - PAD, Math.max(PAD, viewX(e.clientX))) })
        else if (holding && e.buttons === 1) setN(sceneAt(viewX(e.clientX), SCENE_COUNT, W, PAD))
      }}
      onPointerUp={(e) => {
        if (drag) {
          if (drag.x < nx - 6) onDrop(drag.factId, drag.x, e.clientX, e.clientY)
          setDrag(null)
        }
        setHolding(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setN(Math.max(1, n - 1))
        if (e.key === 'ArrowRight') setN(Math.min(SCENE_COUNT, n + 1))
      }}
    >
      <defs>
        <pattern id="veil" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#2a3042" strokeWidth="1" />
        </pattern>
      </defs>
      <text x={PAD} y="20" className="label" style={{ fill: 'var(--violet2)' }}>
        knows
      </text>
      <text x={Math.min(nx + 10, W - 110)} y="20" className="label">
        dark
      </text>
      <rect x={PAD} y="36" width={W - 2 * PAD} height="6" rx="3" fill="#141826" />
      <rect x={nx} y="36" width={Math.max(0, W - PAD - nx)} height="6" rx="3" fill="url(#veil)" />
      <rect x={PAD} y="36" width={Math.max(0, nx - PAD)} height="6" rx="3" fill="var(--violet)" />

      {placed.map((p, i) => {
        const pin = pins.find((q) => q.factId === p.factId)
        if (!pin) return null
        const x0 = sceneX(pin.order)
        return (
          <g key={p.factId}>
            <path d={`M ${x0} ${Y} Q ${(x0 + p.x) / 2} 2 ${p.x} ${Y}`} fill="none" stroke={pin.color} strokeWidth="1.2" strokeDasharray="4 3" opacity="0.8" />
            <path d={`M ${nx} ${Y + 3} C ${nx + 26} ${Y + 20 + i * 10} ${nx + 52} ${Y + 28 + i * 10} ${nx + 84} ${Y + 26 + i * 10}`} fill="none" stroke="var(--violet)" strokeWidth="1.2" />
            <text x={nx + 90} y={Y + 29 + i * 10} className="label" style={{ fill: 'var(--violet2)' }}>
              branch
            </text>
          </g>
        )
      })}

      {pins.map((pin, i) => {
        const inj = placed.find((p) => p.factId === pin.factId)
        const pend = pending && pending.factId === pin.factId ? pending : null
        const dragging = drag && drag.factId === pin.factId ? drag : null
        const px = inj ? inj.x : pend ? pend.x : dragging ? dragging.x : sceneX(pin.order)
        const known = n >= pin.order
        const foreign = Boolean(inj || pend)
        const movable = !known && !foreign
        const crossed = dragging ? dragging.x < nx : false
        return (
          <g
            key={pin.factId}
            className={movable ? 'pin movable' : 'pin'}
            onPointerDown={
              movable
                ? (e) => {
                    e.stopPropagation()
                    svg.current?.setPointerCapture(e.pointerId)
                    setDrag({ factId: pin.factId, x: sceneX(pin.order) })
                  }
                : undefined
            }
          >
            {(foreign || crossed) && <circle cx={px} cy={Y} r="11" fill="none" stroke={pin.color} strokeWidth="1" opacity="0.6" />}
            <circle cx={px} cy={Y} r={foreign || dragging ? 5.5 : 4} fill={known || foreign ? pin.color : '#2b3145'} stroke={pin.color} strokeWidth={known || foreign ? 0 : 1.2} />
            <text x={px} y={66 + (i % 2) * 15} textAnchor="middle" className="label" style={known || foreign ? { fill: pin.color } : undefined}>
              {pin.name}{inj ? ` · ${inj.label}` : ''}
            </text>
          </g>
        )
      })}

      <line x1={nx} y1="26" x2={nx} y2="52" stroke="var(--text)" strokeWidth="1" />
      <circle cx={nx} cy={Y} r="6.5" fill="var(--violet)" stroke="var(--void)" strokeWidth="2" />
    </svg>
  )
}
