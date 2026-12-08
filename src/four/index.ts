export type Vec4 = readonly [number, number, number, number]
export type Vec3 = readonly [number, number, number]
export type Plane = 'xy' | 'xz' | 'xw' | 'yz' | 'yw' | 'zw'
export type Rotation = Partial<Record<Plane, number>>
export type Shape = { vertices: Vec4[]; edges: [number, number][] }

const AXES: Record<Plane, [number, number]> = {
  xy: [0, 1],
  xz: [0, 2],
  xw: [0, 3],
  yz: [1, 2],
  yw: [1, 3],
  zw: [2, 3]
}

// In four dimensions a rotation happens inside a plane, not around an axis. There are six planes.
export function rotate(v: Vec4, plane: Plane, angle: number): Vec4 {
  const [i, j] = AXES[plane]
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const o = [v[0], v[1], v[2], v[3]]
  o[i] = v[i] * c - v[j] * s
  o[j] = v[i] * s + v[j] * c
  return [o[0], o[1], o[2], o[3]]
}

export function applyRotation(v: Vec4, rotation: Rotation): Vec4 {
  let r = v
  for (const plane of Object.keys(rotation) as Plane[]) r = rotate(r, plane, rotation[plane] ?? 0)
  return r
}

// Perspective: a point that moves away along w (or z) shrinks.
export function project4(v: Vec4, distance = 2.6): Vec3 {
  const k = 1 / (distance - v[3])
  return [v[0] * k, v[1] * k, v[2] * k]
}

export function project3(p: Vec3, distance = 4.5): Vec3 {
  const k = 1 / (distance - p[2])
  return [p[0] * k, p[1] * k, p[2]]
}

export function tesseract(): Shape {
  const vertices: Vec4[] = []
  for (let i = 0; i < 16; i++) {
    vertices.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1])
  }
  const edges: [number, number][] = []
  for (let a = 0; a < 16; a++) {
    for (let b = a + 1; b < 16; b++) {
      const diff = a ^ b
      if ((diff & (diff - 1)) === 0) edges.push([a, b])
    }
  }
  return { vertices, edges }
}
