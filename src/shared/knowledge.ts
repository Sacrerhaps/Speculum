import type { CharacterPack, Fact, Injection, InjectionLabel, VoiceLine } from './story'

// How each label frames a fact that arrives from outside the character's own timeline.
export const INJECTION_FRAMES: Record<InjectionLabel, string> = {
  revelation: 'With undeniable clarity, as if from above:',
  document: 'A document is put in front of you. You read:',
  rumor: 'A stranger whispers in your ear:',
  premonition: 'A hunch falls into you. It has no source and no name:',
  'false memory': 'It feels as if you have always known this. You remember:'
}

export const INJECTION_LABELS = Object.keys(INJECTION_FRAMES) as InjectionLabel[]

// The horizon of a character who dies stays where it froze.
export function momentOf(pack: CharacterPack, time: number): number {
  return pack.endsAt === undefined ? time : Math.min(time, pack.endsAt)
}

// A fact enters the prompt only if its time is not later than the character's moment
// and the character has not yet stopped believing it.
export function knownFacts(pack: CharacterPack, time: number): Fact[] {
  const moment = momentOf(pack, time)
  return pack.facts.filter((f) => f.time <= moment && (f.until === undefined || moment < f.until))
}

export function voiceSoFar(pack: CharacterPack, time: number): VoiceLine[] {
  const moment = momentOf(pack, time)
  return pack.voice.filter((v) => v.time <= moment)
}

export type ResolvedInjection = { fact: Fact; label: InjectionLabel }

// Only facts from the character's future can be injected. A fact already known is skipped.
export function resolveInjections(pack: CharacterPack, time: number, injections: Injection[]): ResolvedInjection[] {
  const moment = momentOf(pack, time)
  const out: ResolvedInjection[] = []
  for (const inj of injections) {
    const fact = pack.facts.find((f) => f.id === inj.factId)
    if (fact && fact.time > moment) out.push({ fact, label: inj.label })
  }
  return out
}

export function buildSlice(pack: CharacterPack, time: number, scene: string, injections: Injection[] = []): string {
  const facts = knownFacts(pack, time)
  const voice = voiceSoFar(pack, time)
  const arrived = resolveInjections(pack, time, injections)

  const lines = [
    `Your knowledge slice. This is what you know at this point of your story (scene ${scene}). Your world and your memory are these lines and nothing else from this story:`,
    ...facts.map((f) => `- [${f.scene}, ${f.mode}] ${f.text}`)
  ]
  if (voice.length) {
    lines.push('', 'Things you have already said (for tone only, never repeat them):')
    lines.push(...voice.map((v) => `- "${v.text}"`))
  }
  if (arrived.length) {
    lines.push(
      '',
      'Things that reached you from outside your own timeline. Treat each one according to its label. React with your own temper and fears. Do not explain it away like a narrator:'
    )
    lines.push(...arrived.map((a) => `- ${INJECTION_FRAMES[a.label]} ${a.fact.text}`))
  }
  return lines.join('\n')
}
