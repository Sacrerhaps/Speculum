// Types shared by the engine, the sample data and the renderer.
// Story time runs from 0 to 1 and is set by whoever prepares the work.

export type Confidence = 'high' | 'medium' | 'low'

export type Scene = {
  order: number // reading order, starting at 1
  id: string // label used in the work, for example "1.5"
  title: string
  start: number // story time interval, 0..1
  end: number
  confidence: Confidence
}

// How the character came to know a fact.
export type KnowledgeMode = 'witnessed' | 'told' | 'inferred' | 'believed'

export type Fact = {
  id: string
  time: number // story time at which the character learns it
  until?: number // story time at which the character stops believing it (exclusive)
  scene: string // scene label, or "offstage"
  mode: KnowledgeMode
  text: string
}

export type VoiceLine = { time: number; scene: string; text: string }

export type CharacterPack = {
  id: string
  name: string
  identity: string // time-neutral: who they are, how they speak, what they never say
  voice: VoiceLine[] // lines the character has spoken, used for tone only
  facts: Fact[]
  endsAt?: number // the horizon freezes here (a character who dies)
}

export type InjectionLabel = 'revelation' | 'document' | 'rumor' | 'premonition' | 'false memory'

// A fact pulled from later in the story into the character's present.
export type Injection = { factId: string; label: InjectionLabel }
