import type { CharacterPack } from '../shared/story'
import { HAMLET } from './hamlet/hamlet'
import { OPHELIA } from './hamlet/ophelia'
import { PINS } from './hamlet/pins'
import { OPENERS } from './openers'
import { SCENES, SCENE_COUNT } from './hamlet/scenes'

// The sample work bundled with the app: Hamlet, by William Shakespeare (public domain).
export const WORK_TITLE = 'Hamlet'
export const CHARACTERS: CharacterPack[] = [HAMLET, OPHELIA]
export const getCharacter = (id: string): CharacterPack | undefined => CHARACTERS.find((c) => c.id === id)
export { SCENES, SCENE_COUNT, PINS, OPENERS }
