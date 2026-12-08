import type { Injection } from './story'

export type Health = {
  versions: { electron: string; node: string; chrome: string }
  encryption: boolean
  keyStored: boolean
  dataDir: string
}

export type HistoryLine = { role: 'you' | 'character' | 'stimulus'; text: string }

export type AskRequest = {
  question: string
  characterId: string
  time: number // story time of the character's moment
  scene: string
  history: HistoryLine[]
  injections: Injection[]
}

export type AskReply = {
  text: string
  model: string
  stopReason: string
  cost: number // US dollars
  inputTokens: number
  outputTokens: number
  cacheRead: number
  cacheWrite: number
  refusal?: string
}

export type ShellApi = {
  health: () => Promise<Health>
  saveKey: (key: string) => Promise<boolean>
  deleteKey: () => Promise<boolean>
  ask: (request: AskRequest) => Promise<AskReply>
  onChunk: (listen: (text: string) => void) => () => void
  speak: (text: string) => Promise<boolean>
  hush: () => Promise<boolean>
}
