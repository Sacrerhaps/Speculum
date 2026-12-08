import type { Pin } from '../types'

// SAMPLE DATA. Facts that can be pulled back with the god's hand, with hand-written sample replies.
// The replies are not model output. They stand in when no API key is set, and they are marked as samples in the UI.
export const PINS: Pin[] = [
  {
    characterId: 'hamlet', factId: 'murder-revealed', order: 5, name: 'the ghost speaks', color: 'var(--blood)',
    stimulus: 'Your father was poisoned in his orchard by your uncle. The serpent story is a lie.',
    sampleReply:
      "(a short laugh, then nothing) Poison, in the ear, while he slept. You say it like a man reading out a bill of sale. Who gave you that? No. Don't tell me. Tell me who else has heard it.",
    lens:
      'He deflects into "who told you", which fits the guarded voice from 1.2. The weak spot: he drops the question of the source too early. A man who has recently buried his father would test the speaker first.'
  },
  {
    characterId: 'hamlet', factId: 'king-flees-play', order: 9, name: 'the king flees', color: 'var(--violet)',
    stimulus: 'When the poison was poured on the stage, the king stood up, called for lights and left.',
    sampleReply:
      "Left, did he. (pause) Careful. You hand me something I haven't earned. If I believe it now I stop thinking, and thinking is all I have that he hasn't taken. Who watched him go?",
    lens:
      'He refuses proof he has not paid for, which agrees with his doubt about the ghost in 2.2. It reads well. The last question comes in a little neat, as a closing beat.'
  },
  {
    characterId: 'hamlet', factId: 'killed-polonius', order: 11, name: 'Polonius dies', color: 'var(--dim)',
    stimulus: 'The old counsellor Polonius is dead. He was stabbed through a curtain.',
    sampleReply:
      "Dead? The man who would give a speech on being dead? (short breath) Then he is finally quiet. I would like that to be a joke. Tell me who struck him, and tell me it was not me.",
    lens:
      'The joke breaks on "tell me it was not me": the dread is in the right place for a man who cannot yet tell vengeance from accident. Fine, but "tell me" appears twice in two sentences.'
  },
  {
    characterId: 'ophelia', factId: 'used-as-bait', order: 8, name: 'the nunnery', color: 'var(--blood)',
    stimulus: 'Your father and the king will stand behind the curtain while you speak with the prince.',
    sampleReply:
      "(looks down) Behind the curtain. Then what I am to say was written before I came in. (folds her hands) My father is careful of me. I did not know I was a thing to be set out.",
    lens:
      'The quiet, correct phrasing holds. "A thing to be set out" is a good image from a girl raised to be arranged. It lands a little early, since she has only just been warned.'
  },
  {
    characterId: 'ophelia', factId: 'father-dead', order: 16, name: 'her father dies', color: 'var(--violet)',
    stimulus: 'Your father is dead. The prince killed him.',
    sampleReply:
      "(very still) He told me what to say before I knew I would need to say it. ... Who would do that to him? Not anyone I know.",
    lens:
      'The reply is too contained. She answers with a fact about obedience where grief should crack the line. It is the right voice for her before 4.5, but the shock is under-played.'
  }
]
