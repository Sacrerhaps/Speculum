// Prices in US dollars per million tokens. Cache writes cost 1.25 times the input price.
// These are constants, not a lookup: check them against the current price list before trusting a total.
export const PRICES = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 }

export type Usage = {
  input_tokens?: number | null
  output_tokens?: number | null
  cache_read_input_tokens?: number | null
  cache_creation_input_tokens?: number | null
}

export type Counts = { input: number; output: number; cacheRead: number; cacheWrite: number }

export function countTokens(usage: Usage): Counts {
  return {
    input: usage.input_tokens ?? 0,
    output: usage.output_tokens ?? 0,
    cacheRead: usage.cache_read_input_tokens ?? 0,
    cacheWrite: usage.cache_creation_input_tokens ?? 0
  }
}

export function computeCost(counts: Counts, prices = PRICES): number {
  return (
    (counts.input * prices.input +
      counts.output * prices.output +
      counts.cacheRead * prices.cacheRead +
      counts.cacheWrite * prices.cacheWrite) /
    1e6
  )
}
