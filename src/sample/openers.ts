import type { Opener } from './types'

// SAMPLE DATA. One hand-written exchange per character, shown before anything is asked.
export const OPENERS: Opener[] = [
  {
    characterId: 'hamlet',
    sceneOrder: 2,
    question: 'Your uncle wears the crown and your mother has married him. Does it trouble you?',
    reply: "Trouble? (a thin smile) It is the weather in this house, friend. After two months one stops remarking on the rain. Is it you who is troubled? You ask very gently."
  },
  {
    characterId: 'ophelia',
    sceneOrder: 3,
    question: 'They say the prince has been writing to you.',
    reply: "He has been kind, sir. (folds her hands) My father says kindness in a prince is a thing to be weighed, and I am learning the scales."
  }
]
