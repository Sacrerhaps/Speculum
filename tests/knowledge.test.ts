import { describe, expect, it } from 'vitest'
import { buildSlice, knownFacts, momentOf, resolveInjections, voiceSoFar } from '../src/shared/knowledge'
import type { CharacterPack } from '../src/shared/story'
import { HAMLET } from '../src/sample/hamlet/hamlet'
import { OPHELIA } from '../src/sample/hamlet/ophelia'
import { SCENES } from '../src/sample'

const end = (id: string): number => SCENES.find((s) => s.id === id)!.end
const ids = (pack: CharacterPack, time: number): string[] => knownFacts(pack, time).map((f) => f.id)

describe('knowledge slicing', () => {
  it('leaves out the murder before scene 1.5 and includes it after', () => {
    expect(ids(HAMLET, end('1.4'))).not.toContain('murder-revealed')
    expect(ids(HAMLET, end('1.5'))).toContain('murder-revealed')
  })

  it('includes a fact exactly at its own time', () => {
    const pack: CharacterPack = { id: 'x', name: 'X', identity: '', voice: [], facts: [{ id: 'a', time: 0.5, scene: '1', mode: 'told', text: 'a' }] }
    expect(ids(pack, 0.4999)).toEqual([])
    expect(ids(pack, 0.5)).toEqual(['a'])
  })

  it('drops a belief once its until time has passed', () => {
    expect(ids(HAMLET, end('1.2'))).toContain('official-story')
    expect(ids(HAMLET, end('1.4'))).toContain('official-story')
    expect(ids(HAMLET, end('1.5'))).not.toContain('official-story')
  })

  it('only ever grows for facts without an until time', () => {
    const permanent = HAMLET.facts.filter((f) => f.until === undefined).map((f) => f.id)
    let previous = 0
    for (const s of SCENES) {
      const count = ids(HAMLET, s.end).filter((id) => permanent.includes(id)).length
      expect(count).toBeGreaterThanOrEqual(previous)
      previous = count
    }
  })

  it('never lets a later fact into an earlier slice', () => {
    for (const s of SCENES) {
      for (const f of knownFacts(HAMLET, s.end)) expect(f.time).toBeLessThanOrEqual(s.end)
    }
  })

  it('knows about the closet killing only after scene 3.4', () => {
    expect(ids(HAMLET, end('3.3'))).not.toContain('killed-polonius')
    expect(ids(HAMLET, end('3.4'))).toContain('killed-polonius')
  })

  it('keeps an offstage fact on story time, not on scene order', () => {
    expect(ids(HAMLET, end('4.4'))).not.toContain('sealed-commission')
    expect(ids(HAMLET, end('4.5'))).toContain('sealed-commission')
  })

  it('only shows voice lines already spoken', () => {
    expect(voiceSoFar(HAMLET, end('1.2')).map((v) => v.scene)).toEqual(['1.2', '1.2', '1.2'])
    expect(voiceSoFar(HAMLET, end('1.2')).some((v) => v.text.includes('rest is silence'))).toBe(false)
    expect(voiceSoFar(HAMLET, end('5.2')).some((v) => v.text.includes('rest is silence'))).toBe(true)
  })

  it('freezes the horizon of a character who dies', () => {
    expect(momentOf(OPHELIA, 0.3)).toBe(0.3)
    expect(momentOf(OPHELIA, 0.99)).toBe(OPHELIA.endsAt)
    expect(ids(OPHELIA, 0.99)).toEqual(ids(OPHELIA, OPHELIA.endsAt!))
    expect(buildSlice(OPHELIA, 0.99, '4.5')).toBe(buildSlice(OPHELIA, OPHELIA.endsAt!, '4.5'))
  })

  it('gives two characters different slices at the same moment', () => {
    const t = end('3.1')
    expect(ids(HAMLET, t)).not.toEqual(ids(OPHELIA, t))
    expect(ids(OPHELIA, t)).toContain('used-as-bait')
    expect(ids(HAMLET, t)).not.toContain('used-as-bait')
  })
})

describe('injection', () => {
  const moment = end('1.2')

  it('accepts a future fact and rejects one already known', () => {
    const r = resolveInjections(HAMLET, moment, [
      { factId: 'murder-revealed', label: 'revelation' },
      { factId: 'father-dead', label: 'rumor' },
      { factId: 'no-such-fact', label: 'document' }
    ])
    expect(r.map((x) => x.fact.id)).toEqual(['murder-revealed'])
  })

  it('puts the injected fact under its own heading with the label frame', () => {
    const plain = buildSlice(HAMLET, moment, '1.2')
    expect(plain).not.toContain('poured poison')
    const slice = buildSlice(HAMLET, moment, '1.2', [{ factId: 'murder-revealed', label: 'rumor' }])
    expect(slice).toContain('outside your own timeline')
    expect(slice).toContain('A stranger whispers in your ear:')
    expect(slice).toContain('poured poison')
  })

  it('keeps the official story next to the injected murder, so the character feels the conflict', () => {
    const slice = buildSlice(HAMLET, moment, '1.2', [{ factId: 'murder-revealed', label: 'document' }])
    expect(slice).toContain('serpent sting')
    expect(slice).toContain('A document is put in front of you')
  })
})

describe('slice text', () => {
  it('names the scene and lists facts with their scene and mode', () => {
    const slice = buildSlice(HAMLET, end('1.2'), '1.2')
    expect(slice).toContain('scene 1.2')
    expect(slice).toContain('[1.2, told]')
  })

  it('does not mention any later event before it happens', () => {
    const slice = buildSlice(HAMLET, end('1.2'), '1.2')
    for (const word of ['poured poison', 'England', 'duel', 'poisoned foil', 'curtain']) expect(slice).not.toContain(word)
  })

  it('keeps the identity block free of events', () => {
    for (const pack of [HAMLET, OPHELIA]) {
      for (const word of ['poison', 'murder', 'England', 'duel']) expect(pack.identity).not.toContain(word)
    }
  })
})
