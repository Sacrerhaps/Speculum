import { describe, expect, it } from 'vitest'
import { applyRotation, project3, project4, rotate, tesseract } from '../src/four'
import type { Vec4 } from '../src/four'
import { sceneAt, scenePoint, sceneTime, timelineX } from '../src/four/placement'
import { SCENES, SCENE_COUNT } from '../src/sample'

const norm = (v: Vec4): number => Math.hypot(...v)

describe('tesseract', () => {
  it('has 16 vertices and 32 edges', () => {
    const t = tesseract()
    expect(t.vertices).toHaveLength(16)
    expect(t.edges).toHaveLength(32)
  })

  it('joins vertices that differ in exactly one coordinate', () => {
    const t = tesseract()
    for (const [a, b] of t.edges) {
      const diff = t.vertices[a].filter((c, i) => c !== t.vertices[b][i])
      expect(diff).toHaveLength(1)
    }
  })
})

describe('rotation', () => {
  it('keeps the length of a vector', () => {
    const v: Vec4 = [0.3, -0.5, 0.8, 0.1]
    const r = applyRotation(v, { xy: 0.7, xw: 1.1, zw: -0.4, yz: 2 })
    expect(norm(r)).toBeCloseTo(norm(v), 10)
  })

  it('turns x into w by a quarter turn in the xw plane', () => {
    const r = rotate([1, 0, 0, 0], 'xw', Math.PI / 2)
    expect(r[0]).toBeCloseTo(0)
    expect(r[3]).toBeCloseTo(1)
  })

  it('leaves the other two axes alone', () => {
    const r = rotate([0.2, 0.4, 0.6, 0.8], 'xw', 1)
    expect(r[1]).toBe(0.4)
    expect(r[2]).toBe(0.6)
  })
})

describe('projection', () => {
  it('shrinks a point that moves away along w', () => {
    const near = project4([1, 1, 1, -1])
    const far = project4([1, 1, 1, 1])
    expect(Math.abs(far[0])).toBeGreaterThan(Math.abs(near[0]))
    expect(project3([1, 1, 0.5])[0]).toBeGreaterThan(0)
  })
})

describe('scene placement', () => {
  it('puts the first scene at x = -1 and the last at x = 1', () => {
    expect(scenePoint(SCENES[0], SCENE_COUNT)[0]).toBe(-1)
    expect(scenePoint(SCENES[SCENE_COUNT - 1], SCENE_COUNT)[0]).toBe(1)
  })

  it('maps story time 0..1 onto w = -1..1', () => {
    const early = scenePoint({ order: 1, id: 'a', title: '', start: 0, end: 0, confidence: 'high' }, 2)
    const late = scenePoint({ order: 2, id: 'b', title: '', start: 1, end: 1, confidence: 'high' }, 2)
    expect(early[3]).toBe(-1)
    expect(late[3]).toBe(1)
  })

  it('uses the middle of the story interval', () => {
    expect(sceneTime({ order: 1, id: 'a', title: '', start: 0.2, end: 0.4, confidence: 'low' })).toBeCloseTo(0.3)
  })

  it('keeps y and z at zero', () => {
    for (const s of SCENES) {
      const p = scenePoint(s, SCENE_COUNT)
      expect(p[1]).toBe(0)
      expect(p[2]).toBe(0)
    }
  })

  it('does not divide by zero for a single scene', () => {
    expect(scenePoint({ order: 1, id: 'a', title: '', start: 0, end: 1, confidence: 'high' }, 1)[0]).toBe(0)
    expect(timelineX(1, 1, 1000, 40)).toBe(40)
  })
})

describe('timeline strip', () => {
  it('spreads scenes evenly between the padding', () => {
    expect(timelineX(1, 5, 1000, 40)).toBe(40)
    expect(timelineX(5, 5, 1000, 40)).toBe(960)
    expect(timelineX(3, 5, 1000, 40)).toBe(500)
  })

  it('finds the scene nearest to a position and clamps at the ends', () => {
    expect(sceneAt(500, 5, 1000, 40)).toBe(3)
    expect(sceneAt(-100, 5, 1000, 40)).toBe(1)
    expect(sceneAt(5000, 5, 1000, 40)).toBe(5)
  })

  it('round-trips a scene through its position', () => {
    for (let n = 1; n <= SCENE_COUNT; n++) expect(sceneAt(timelineX(n, SCENE_COUNT, 1000, 40), SCENE_COUNT, 1000, 40)).toBe(n)
  })
})
