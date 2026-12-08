// Types for the sample layer only.
export type Pin = {
  characterId: string
  factId: string
  order: number // reading order of the scene where the character learns the fact
  name: string
  color: string
  stimulus: string // what is shown in the transcript when the fact is pulled back
  sampleReply: string
  lens: string
}

export type Opener = { characterId: string; sceneOrder: number; question: string; reply: string }
