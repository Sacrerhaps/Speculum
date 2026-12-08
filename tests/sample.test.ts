import { describe, expect, it } from 'vitest'
import { CHARACTERS, PINS, SCENES, OPENERS } from '../src/sample'

describe('sample data', () => {
  it('lists scenes in reading order with valid story time intervals', () => {
    SCENES.forEach((s, i) => {
      expect(s.order).toBe(i + 1)
      expect(s.start).toBeGreaterThanOrEqual(0)
      expect(s.end).toBeLessThanOrEqual(1)
      expect(s.start).toBeLessThanOrEqual(s.end)
    })
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length)
  })

  it('never lets story time run backwards for this play', () => {
    for (let i = 1; i < SCENES.length; i++) expect(SCENES[i].start).toBeGreaterThanOrEqual(SCENES[i - 1].end - 1e-9)
  })

  it('has unique fact ids and times inside 0..1', () => {
    for (const c of CHARACTERS) {
      expect(new Set(c.facts.map((f) => f.id)).size).toBe(c.facts.length)
      for (const f of c.facts) {
        expect(f.time).toBeGreaterThanOrEqual(0)
        expect(f.time).toBeLessThanOrEqual(1)
        if (f.until !== undefined) expect(f.until).toBeGreaterThan(f.time)
      }
      for (const v of c.voice) expect(v.time).toBeLessThanOrEqual(c.endsAt ?? 1)
    }
  })

  it('places each fact inside the interval of the scene it names', () => {
    for (const c of CHARACTERS) {
      for (const f of c.facts) {
        const scene = SCENES.find((s) => s.id === f.scene)
        if (!scene) continue
        expect(f.time).toBeGreaterThanOrEqual(scene.start - 1e-9)
        expect(f.time).toBeLessThanOrEqual(scene.end + 1e-9)
      }
    }
  })

  it('ties each pin to a real fact in the scene it points at', () => {
    for (const pin of PINS) {
      const pack = CHARACTERS.find((c) => c.id === pin.characterId)!
      const fact = pack.facts.find((f) => f.id === pin.factId)!
      expect(fact).toBeDefined()
      expect(SCENES[pin.order - 1].id).toBe(fact.scene)
    }
  })

  it('has an opener scene for each character', () => {
    for (const c of CHARACTERS) expect(OPENERS.some((o) => o.characterId === c.id)).toBe(true)
  })
})
