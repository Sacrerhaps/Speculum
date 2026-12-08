let ctx: AudioContext | null = null
let master: GainNode | null = null
const LEVEL = 0.22

function brownNoise(c: AudioContext): AudioBuffer {
  const buf = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    d[i] = last * 3.5
  }
  return buf
}

export const toneIsOn = (): boolean => ctx !== null

// Room tone: brown noise and a 55 Hz hum. No music. Only the hum of the room itself.
export async function toneOn(): Promise<void> {
  if (ctx) return
  ctx = new AudioContext()
  const source = ctx.createBufferSource()
  source.buffer = brownNoise(ctx)
  source.loop = true
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 140
  const hum = ctx.createOscillator()
  hum.frequency.value = 55
  const humGain = ctx.createGain()
  humGain.gain.value = 0.18
  master = ctx.createGain()
  master.gain.value = 0
  source.connect(low).connect(master)
  hum.connect(humGain).connect(master)
  master.connect(ctx.destination)
  source.start()
  hum.start()
  master.gain.linearRampToValueAtTime(LEVEL, ctx.currentTime + 2)
}

export function toneOff(): void {
  if (!ctx || !master) return
  const c = ctx
  master.gain.linearRampToValueAtTime(0, c.currentTime + 0.8)
  setTimeout(() => void c.close(), 900)
  ctx = null
  master = null
}

// At an injection the tone is cut for 700 ms and then comes back slowly.
export function toneCut(ms = 700): void {
  if (!ctx || !master) return
  const g = master.gain
  const t = ctx.currentTime
  g.cancelScheduledValues(t)
  g.setValueAtTime(g.value, t)
  g.linearRampToValueAtTime(0, t + 0.03)
  g.setValueAtTime(0, t + ms / 1000)
  g.linearRampToValueAtTime(LEVEL, t + ms / 1000 + 0.8)
}
