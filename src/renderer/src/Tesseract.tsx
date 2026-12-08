import { useEffect, useRef } from 'react'
import { applyRotation, project3, project4, tesseract } from '../../four'
import type { Vec4 } from '../../four'
import { scenePoint } from '../../four/placement'
import { SCENES, SCENE_COUNT } from '../../sample'

const SHAPE = tesseract()
const POINTS: Vec4[] = SCENES.map((s) => scenePoint(s, SCENE_COUNT))

type Props = { gaze: number; n: number; branch: { source: number; target: number } | null; shake: number }

export default function Tesseract({ gaze, n, branch, shake }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef({ gaze, n, branch })
  live.current = { gaze, n, branch }
  const impulse = useRef(0)
  const lastShake = useRef(shake)
  if (shake !== lastShake.current) {
    lastShake.current = shake
    impulse.current += 0.45
  }

  useEffect(() => {
    const cv = canvas.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      cv.width = cv.clientWidth * dpr
      cv.height = cv.clientHeight * dpr
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(cv)

    let t = 0
    let w = live.current.gaze * (Math.PI / 2)
    let frame = 0
    const draw = () => {
      t += 0.004
      impulse.current *= 0.93
      w += (live.current.gaze * (Math.PI / 2) + impulse.current - w) * 0.07
      const rotation = { xw: w, xy: 0.14 * Math.sin(t * 1.1), yz: 0.1 * Math.sin(t * 0.7), zw: 0.06 * Math.sin(t * 0.5) }
      const W = cv.width
      const H = cv.height
      // Two perspective divisions shrink the coordinates; the scale brings them back to the panel size.
      const S = Math.min(W, H) * 1.8
      const toScreen = (v: Vec4) => {
        const p = project3(project4(applyRotation(v, rotation)))
        return [W / 2 + p[0] * S, H / 2 + p[1] * S] as const
      }
      // The scenes use an orthogonal projection so that scenes at the same story time
      // do not fan out because of perspective and collapse to one point when w has turned fully.
      const SP = Math.min(W, H) * 0.22
      const toScreenFlat = (v: Vec4) => {
        const r = applyRotation(v, rotation)
        return [W / 2 + r[0] * SP, H / 2 + r[1] * SP] as const
      }
      ctx.clearRect(0, 0, W, H)
      ctx.lineCap = 'round'

      const K = SHAPE.vertices.map(toScreen)
      for (const [a, b] of SHAPE.edges) {
        const wa = SHAPE.vertices[a][3]
        const wb = SHAPE.vertices[b][3]
        const outer = wa > 0 && wb > 0
        const inner = wa < 0 && wb < 0
        ctx.strokeStyle = outer ? 'rgba(169,155,255,0.55)' : inner ? 'rgba(130,138,160,0.35)' : 'rgba(70,214,168,0.22)'
        ctx.lineWidth = (outer ? 1.3 : 1) * dpr
        ctx.beginPath()
        ctx.moveTo(K[a][0], K[a][1])
        ctx.lineTo(K[b][0], K[b][1])
        ctx.stroke()
      }

      const N = POINTS.map(toScreenFlat)
      const { n: current, branch: br } = live.current
      if (br) {
        const a = N[br.source - 1]
        const b = N[br.target - 1]
        ctx.strokeStyle = 'rgba(169,155,255,0.85)'
        ctx.lineWidth = 1.2 * dpr
        ctx.setLineDash([5 * dpr, 4 * dpr])
        ctx.beginPath()
        ctx.moveTo(a[0], a[1])
        ctx.lineTo(b[0], b[1])
        ctx.stroke()
        ctx.setLineDash([])
      }
      SCENES.forEach((s, i) => {
        const [x, y] = N[i]
        const known = s.order <= current
        const now = s.order === current
        ctx.fillStyle = now ? '#e7e3ff' : known ? 'rgba(169,155,255,0.95)' : 'rgba(130,138,160,0.3)'
        ctx.beginPath()
        ctx.arc(x, y, (now ? 4.2 : known ? 2.6 : 2) * dpr, 0, Math.PI * 2)
        ctx.fill()
        if (now) {
          ctx.strokeStyle = 'rgba(231,227,255,0.5)'
          ctx.lineWidth = 1 * dpr
          ctx.beginPath()
          ctx.arc(x, y, 9 * dpr, 0, Math.PI * 2)
          ctx.stroke()
          ctx.fillStyle = 'rgba(231,227,255,0.85)'
          ctx.font = `${11 * dpr}px -apple-system, sans-serif`
          ctx.fillText(`${s.id} ${s.title}`, x + 13 * dpr, y + 4 * dpr)
        }
      })
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={canvas} className="tesseract" />
}
