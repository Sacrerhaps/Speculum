import type { Vec4 } from './index'
import type { Scene } from '../shared/story'

// Story time of a scene: the middle of its interval.
export const sceneTime = (scene: Scene): number => (scene.start + scene.end) / 2

// A scene sits inside the tesseract: x is reading order, w is story time. y and z stay zero.
export function scenePoint(scene: Scene, count: number): Vec4 {
  const x = count > 1 ? ((scene.order - 1) / (count - 1)) * 2 - 1 : 0
  return [x, 0, 0, sceneTime(scene) * 2 - 1]
}

// Horizontal position of a scene on the timeline strip.
export function timelineX(order: number, count: number, width: number, pad: number): number {
  return count > 1 ? pad + ((order - 1) / (count - 1)) * (width - 2 * pad) : pad
}

// The scene nearest to a horizontal position on the strip.
export function sceneAt(x: number, count: number, width: number, pad: number): number {
  const s = ((x - pad) / (width - 2 * pad)) * (count - 1) + 1
  return Math.round(Math.min(count, Math.max(1, s)))
}
