import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AskRequest } from '../src/shared/shell'

// The SDK is replaced by a fake. Nothing here touches the network.
const sdk = vi.hoisted(() => {
  class APIError extends Error {
    status?: number
    constructor(status: number | undefined, message: string) {
      super(message)
      this.status = status
    }
  }
  class AuthenticationError extends APIError {}
  class RateLimitError extends APIError {}
  class BadRequestError extends APIError {}
  class APIConnectionError extends APIError {}

  type Script = { message?: unknown; error?: Error }
  const state = { scripts: [] as Script[], calls: [] as Record<string, unknown>[], keys: [] as string[] }

  class Anthropic {
    static APIError = APIError
    static AuthenticationError = AuthenticationError
    static RateLimitError = RateLimitError
    static BadRequestError = BadRequestError
    static APIConnectionError = APIConnectionError
    beta = {
      messages: {
        stream: (params: Record<string, unknown>) => {
          state.calls.push(params)
          const script = state.scripts.shift()
          const handlers: Record<string, (t: string) => void> = {}
          return {
            on: (name: string, fn: (t: string) => void) => {
              handlers[name] = fn
            },
            finalMessage: async () => {
              if (script?.error) throw script.error
              const message = script?.message as { content: { type: string; text?: string }[] }
              for (const b of message.content) if (b.type === 'text') handlers.text?.(b.text ?? '')
              return message
            }
          }
        }
      }
    }
    constructor(opts: { apiKey: string }) {
      state.keys.push(opts.apiKey)
    }
  }
  return { Anthropic, state, errors: { APIError, AuthenticationError, RateLimitError, BadRequestError, APIConnectionError } }
})

vi.mock('@anthropic-ai/sdk', () => ({ default: sdk.Anthropic }))

import { ask, buildSystem, errorMessage, historyToMessages } from '../src/main/engine'

const reply = (text: string, extra: Record<string, unknown> = {}) => ({
  message: {
    model: 'test-model',
    content: [{ type: 'text', text }],
    stop_reason: 'end_turn',
    usage: { input_tokens: 1000, output_tokens: 100, cache_read_input_tokens: 5000, cache_creation_input_tokens: 2000 },
    ...extra
  }
})

const request = (over: Partial<AskRequest> = {}): AskRequest => ({
  question: 'How are you?',
  characterId: 'hamlet',
  time: 0.04,
  scene: '1.2',
  history: [],
  injections: [],
  ...over
})

let dir: string
let log: string
beforeEach(() => {
  sdk.state.scripts = []
  sdk.state.calls = []
  sdk.state.keys = []
  dir = mkdtempSync(join(tmpdir(), 'speculum-test-'))
  log = join(dir, 'spend.jsonl')
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('ask', () => {
  it('streams chunks, returns the text and prices the usage', async () => {
    sdk.state.scripts.push(reply('Seems, madam? Nay.'))
    const chunks: string[] = []
    const r = await ask('test-key', request(), (c) => chunks.push(c), log)
    expect(chunks).toEqual(['Seems, madam? Nay.'])
    expect(r.text).toBe('Seems, madam? Nay.')
    expect(r.model).toBe('test-model')
    expect(r.cacheRead).toBe(5000)
    expect(r.cacheWrite).toBe(2000)
    expect(r.cost).toBeCloseTo((1000 * 4 + 100 * 20 + 5000 * 0.2 + 2000 * 5) / 1e6, 10)
    expect(r.refusal).toBeUndefined()
    expect(sdk.state.keys).toEqual(['test-key'])
  })

  it('writes one line to the spend log', async () => {
    sdk.state.scripts.push(reply('x'))
    await ask('k', request(), () => {}, log)
    const lines = readFileSync(log, 'utf8').trim().split('\n')
    expect(lines).toHaveLength(1)
    const entry = JSON.parse(lines[0])
    expect(entry.character).toBe('hamlet')
    expect(entry.scene).toBe('1.2')
    expect(entry.cost).toBeGreaterThan(0)
  })

  it('asks for the server-side fallback on the first try', async () => {
    sdk.state.scripts.push(reply('x'))
    await ask('k', request(), () => {}, log)
    expect(sdk.state.calls[0].fallbacks).toBe('default')
    expect(sdk.state.calls[0].betas).toBeDefined()
  })

  it('repeats the call without the fallback field when the endpoint rejects it', async () => {
    sdk.state.scripts.push({ error: new sdk.errors.BadRequestError(400, 'unknown field: fallbacks') }, reply('second try'))
    const r = await ask('k', request(), () => {}, log)
    expect(r.text).toBe('second try')
    expect(sdk.state.calls).toHaveLength(2)
    expect(sdk.state.calls[1].fallbacks).toBeUndefined()
    expect(sdk.state.calls[1].betas).toBeUndefined()
  })

  it('does not retry a bad request that has nothing to do with the fallback', async () => {
    sdk.state.scripts.push({ error: new sdk.errors.BadRequestError(400, 'max_tokens too large') })
    await expect(ask('k', request(), () => {}, log)).rejects.toThrow('max_tokens too large')
    expect(sdk.state.calls).toHaveLength(1)
  })

  it('reports a refusal with the explanation from the API', async () => {
    sdk.state.scripts.push(reply('', { stop_reason: 'refusal', stop_details: { explanation: 'declined by the classifier' } }))
    const r = await ask('k', request(), () => {}, log)
    expect(r.stopReason).toBe('refusal')
    expect(r.refusal).toBe('declined by the classifier')
  })

  it('uses a default text when a refusal has no explanation', async () => {
    sdk.state.scripts.push(reply('', { stop_reason: 'refusal' }))
    const r = await ask('k', request(), () => {}, log)
    expect(r.refusal).toBe('refused by the safety classifier')
  })

  it('treats missing cache counts as zero', async () => {
    sdk.state.scripts.push(reply('x', { usage: { input_tokens: 10, output_tokens: 5 } }))
    const r = await ask('k', request(), () => {}, log)
    expect(r.cacheRead).toBe(0)
    expect(r.cacheWrite).toBe(0)
  })

  it('rejects an unknown character before any call is made', async () => {
    await expect(ask('k', request({ characterId: 'nobody' }), () => {}, log)).rejects.toThrow('Unknown character')
    expect(sdk.state.calls).toHaveLength(0)
  })

  it('passes errors from the stream on to the caller', async () => {
    sdk.state.scripts.push({ error: new sdk.errors.RateLimitError(429, 'slow down') })
    await expect(ask('k', request(), () => {}, log)).rejects.toBeInstanceOf(sdk.errors.RateLimitError)
  })
})

describe('system prompt', () => {
  it('has two cached blocks: identity first, slice second', () => {
    const blocks = buildSystem(request())
    expect(blocks).toHaveLength(2)
    expect(blocks.every((b) => b.cache_control?.type === 'ephemeral')).toBe(true)
    expect(blocks[0].text).toContain('You are Hamlet')
    expect(blocks[1].text).toContain('scene 1.2')
  })

  it('keeps the murder out of an early slice and puts it in a late one', () => {
    expect(buildSystem(request({ time: 0.075 }))[1].text).not.toContain('poured poison')
    expect(buildSystem(request({ time: 0.09, scene: '1.5' }))[1].text).toContain('poured poison')
  })

  it('adds an injected fact only for the requested label', () => {
    const blocks = buildSystem(request({ injections: [{ factId: 'murder-revealed', label: 'premonition' }] }))
    expect(blocks[1].text).toContain('A hunch falls into you')
    expect(blocks[1].text).toContain('poured poison')
  })
})

describe('history', () => {
  it('maps roles and ends with the new question', () => {
    const m = historyToMessages(
      request({
        history: [
          { role: 'you', text: 'one' },
          { role: 'character', text: 'two' },
          { role: 'stimulus', text: 'three' }
        ]
      })
    )
    expect(m.map((x) => x.role)).toEqual(['user', 'assistant', 'user', 'user'])
    expect(m[m.length - 1].content).toBe('How are you?')
  })

  it('drops empty lines and replies that would open the conversation', () => {
    const m = historyToMessages(
      request({
        history: [
          { role: 'character', text: 'opening line' },
          { role: 'you', text: '   ' },
          { role: 'you', text: 'hello' }
        ]
      })
    )
    expect(m.map((x) => x.content)).toEqual(['hello', 'How are you?'])
  })
})

describe('error messages', () => {
  const e = sdk.errors
  it('maps each error class to a plain message', () => {
    expect(errorMessage(new e.AuthenticationError(401, 'bad'))).toBe('The API key is not valid.')
    expect(errorMessage(new e.RateLimitError(429, 'slow'))).toContain('Rate limit')
    expect(errorMessage(new e.BadRequestError(400, 'nope'))).toBe('The request was rejected: nope')
    expect(errorMessage(new e.APIConnectionError(undefined, 'down'))).toBe('Could not connect to the API.')
    expect(errorMessage(new e.APIError(500, 'boom'))).toBe('API error 500: boom')
  })

  it('handles an API error without a status', () => {
    expect(errorMessage(new e.APIError(undefined, 'odd'))).toBe('API error: odd')
  })

  it('falls back to the message of a plain error and to a default', () => {
    expect(errorMessage(new Error('plain'))).toBe('plain')
    expect(errorMessage('string')).toBe('Unknown error.')
  })
})
