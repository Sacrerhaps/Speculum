import { describe, expect, it } from 'vitest'
import { PRICES, computeCost, countTokens } from '../src/shared/cost'

describe('cost', () => {
  it('prices each kind of token', () => {
    const c = computeCost({ input: 1_000_000, output: 0, cacheRead: 0, cacheWrite: 0 })
    expect(c).toBeCloseTo(PRICES.input)
    expect(computeCost({ input: 0, output: 1_000_000, cacheRead: 0, cacheWrite: 0 })).toBeCloseTo(PRICES.output)
    expect(computeCost({ input: 0, output: 0, cacheRead: 1_000_000, cacheWrite: 0 })).toBeCloseTo(PRICES.cacheRead)
    expect(computeCost({ input: 0, output: 0, cacheRead: 0, cacheWrite: 1_000_000 })).toBeCloseTo(PRICES.cacheWrite)
  })

  it('adds the parts', () => {
    // 2000 in, 500 out, 10000 cache read, 3000 cache write
    const c = computeCost({ input: 2000, output: 500, cacheRead: 10000, cacheWrite: 3000 })
    expect(c).toBeCloseTo((2000 * 4 + 500 * 20 + 10000 * 0.2 + 3000 * 5) / 1e6, 10)
  })

  it('charges a cache write at 1.25 times the input price', () => {
    expect(PRICES.cacheWrite).toBeCloseTo(PRICES.input * 1.25)
  })

  it('treats missing counts as zero', () => {
    expect(countTokens({ input_tokens: 10, output_tokens: null })).toEqual({ input: 10, output: 0, cacheRead: 0, cacheWrite: 0 })
    expect(computeCost(countTokens({}))).toBe(0)
  })

  it('accepts a custom price list', () => {
    expect(computeCost({ input: 1_000_000, output: 1_000_000, cacheRead: 0, cacheWrite: 0 }, { input: 1, output: 2, cacheRead: 0, cacheWrite: 0 })).toBe(3)
  })
})
