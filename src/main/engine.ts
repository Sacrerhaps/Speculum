import Anthropic from '@anthropic-ai/sdk'
import { appendFileSync } from 'node:fs'
import { getCharacter } from '../sample'
import { buildSlice } from '../shared/knowledge'
import { computeCost, countTokens } from '../shared/cost'
import type { AskReply, AskRequest } from '../shared/shell'

export const MODEL = 'claude-opus-5-5'

// The API wants the first message to come from the user, so replies that open the history are dropped.
export function historyToMessages(request: AskRequest): Anthropic.Beta.BetaMessageParam[] {
  const messages: Anthropic.Beta.BetaMessageParam[] = []
  for (const line of request.history) {
    if (!line.text.trim()) continue
    const role = line.role === 'character' ? 'assistant' : 'user'
    if (role === 'assistant' && messages.length === 0) continue
    messages.push({ role, content: line.text })
  }
  messages.push({ role: 'user', content: request.question })
  return messages
}

// Two cached blocks: the identity never changes, the slice changes with the moment and the injections.
export function buildSystem(request: AskRequest): Anthropic.Beta.BetaTextBlockParam[] {
  const pack = getCharacter(request.characterId)
  if (!pack) throw new Error(`Unknown character: ${request.characterId}`)
  return [
    { type: 'text', text: pack.identity, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: buildSlice(pack, request.time, request.scene, request.injections), cache_control: { type: 'ephemeral' } }
  ]
}

export async function ask(apiKey: string, request: AskRequest, onChunk: (text: string) => void, spendLog: string): Promise<AskReply> {
  const client = new Anthropic({ apiKey })
  const base = {
    model: MODEL,
    max_tokens: 1200,
    output_config: { effort: 'medium' as const },
    system: buildSystem(request),
    messages: historyToMessages(request)
  }

  // A refused request falls back to another model inside the same call.
  // An endpoint that does not know this field answers 400, and then the call is repeated without it.
  const run = async (withFallback: boolean) => {
    const stream = withFallback
      ? client.beta.messages.stream({ ...base, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
      : client.beta.messages.stream(base)
    stream.on('text', onChunk)
    return stream.finalMessage()
  }

  let message: Anthropic.Beta.BetaMessage
  try {
    message = await run(true)
  } catch (e) {
    if (e instanceof Anthropic.BadRequestError && /fallback/i.test(e.message)) message = await run(false)
    else throw e
  }

  const text = message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
  const counts = countTokens(message.usage)
  const cost = computeCost(counts)
  appendFileSync(
    spendLog,
    JSON.stringify({
      t: new Date().toISOString(), model: message.model, character: request.characterId, scene: request.scene,
      input: counts.input, output: counts.output, cacheRead: counts.cacheRead, cacheWrite: counts.cacheWrite, cost
    }) + '\n'
  )
  return {
    text,
    model: message.model,
    stopReason: message.stop_reason ?? '',
    cost,
    inputTokens: counts.input,
    outputTokens: counts.output,
    cacheRead: counts.cacheRead,
    cacheWrite: counts.cacheWrite,
    refusal: message.stop_reason === 'refusal' ? (message.stop_details?.explanation ?? 'refused by the safety classifier') : undefined
  }
}

// Subclasses first: connection errors are API errors too, and so are the rest.
export function errorMessage(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'The API key is not valid.'
  if (e instanceof Anthropic.RateLimitError) return 'Rate limit reached. Wait a moment and try again.'
  if (e instanceof Anthropic.BadRequestError) return `The request was rejected: ${e.message}`
  if (e instanceof Anthropic.APIConnectionError) return 'Could not connect to the API.'
  if (e instanceof Anthropic.APIError) return `API error${e.status ? ` ${e.status}` : ''}: ${e.message}`
  return e instanceof Error ? e.message : 'Unknown error.'
}
