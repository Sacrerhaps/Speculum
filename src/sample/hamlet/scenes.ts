import type { Scene } from '../../shared/story'

// SAMPLE DATA. Scene list of Hamlet by William Shakespeare (public domain).
// Story time is an estimate made for this sample: Act 1 covers a few days, the rest of the play spreads over
// months, so story time is far from evenly spaced along reading order.
const S = (order: number, id: string, title: string, start: number, end: number, confidence: Scene['confidence'] = 'medium'): Scene => ({
  order, id, title, start, end, confidence
})

export const SCENES: Scene[] = [
  S(1, '1.1', 'The battlements', 0.0, 0.01, 'high'),
  S(2, '1.2', 'The court', 0.03, 0.04, 'high'),
  S(3, '1.3', "Polonius's house", 0.05, 0.06),
  S(4, '1.4', 'The platform', 0.07, 0.075, 'high'),
  S(5, '1.5', 'The ghost speaks', 0.075, 0.09, 'high'),
  S(6, '2.1', "Polonius's house", 0.25, 0.26, 'low'),
  S(7, '2.2', 'A room in the castle', 0.28, 0.34, 'low'),
  S(8, '3.1', 'The nunnery', 0.4, 0.44),
  S(9, '3.2', 'The play', 0.44, 0.52),
  S(10, '3.3', 'The prayer', 0.52, 0.55),
  S(11, '3.4', "The queen's closet", 0.55, 0.6),
  S(12, '4.1', 'The king is told', 0.6, 0.62),
  S(13, '4.2', 'The body is hidden', 0.62, 0.63),
  S(14, '4.3', 'Sent to England', 0.63, 0.65),
  S(15, '4.4', 'A plain in Denmark', 0.66, 0.68),
  S(16, '4.5', 'Ophelia mad', 0.72, 0.76),
  S(17, '4.6', "Horatio's letter", 0.78, 0.8),
  S(18, '4.7', 'The plot with Laertes', 0.8, 0.85),
  S(19, '5.1', 'The churchyard', 0.88, 0.92, 'medium'),
  S(20, '5.2', 'The duel', 0.94, 1.0, 'high')
]
export const SCENE_COUNT = SCENES.length
