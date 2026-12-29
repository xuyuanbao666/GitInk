// Sculpted, softly shaded vertex colours keep the models independent of textures.
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshBasicMaterial } from 'three'

const palette = new Map()
export const TAU = Math.PI * 2
export const clamp = (t, min = 0, max = 1) => Math.max(min, Math.min(max, t))
export const mix = (a, b, t) => a + (b - a) * t
export const plus = (a, b) => a.map((x, i) => x + b[i])
export const minus = (a, b) => a.map((x, i) => x - b[i])
export const mul = (a, t) => a.map((x) => x * t)
export const lerp = (a, b, t) => a.map((x, i) => mix(x, b[i], t))
export const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1))
export const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u]
export const daylight = (h) => clamp(0.46 + 2.1 * Math.sin(((h - 6) * Math.PI) / 12))

export function rgb(c) {
  if (typeof c !== 'number') return c
  if (!palette.has(c)) palette.set(c, new Color(c).toArray())
  return palette.get(c)
}

export const tint = (c, n) => mul(rgb(c), n)
export const wash = (a, b, t) => lerp(rgb(a), rgb(b), clamp(t))

export function curve(controls, t) {
  const x = clamp(t) * (controls.length - 1)
  const i = Math.min(controls.length - 2, Math.floor(x))
  const v = x - i
  const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((ix) => controls[clamp(ix, 0, controls.length - 1)])
  return b.map(
    (s, j) =>
      s +
      0.5 *
        v *
        (c[j] - a[j] + v * (2 * a[j] - 5 * s + 4 * c[j] - d[j] + v * (3 * (s - c[j]) + d[j] - a[j]))),
  )
}

const ZERO = [0, 0, 0]

/** One indexed mesh per model. The last three channels carry fabric or pigment data. */
export class Brush {
  constructor(low = false) {
    this.low = low
  }
  p = []
  c = []
  data = []
  indices = []
  paint = ZERO

  vertex(xyz, color, data = this.paint) {
    const n = this.p.length / 3
    this.p.push(...xyz)
    this.c.push(...rgb(color))
    this.data.push(...data)
    return n
  }

  tri(a, b, c, color, data) {
    this.indices.push(
      this.vertex(a, color, data),
      this.vertex(b, color, data),
      this.vertex(c, color, data),
    )
  }

  quad(a, b, c, d, color, data) {
    const [w, x, y, z] = [a, b, c, d].map((v) => this.vertex(v, color, data))
    this.indices.push(w, x, z, x, y, z)
  }

  // Stitch adjacent rings or an open patch. fn returns [position, color, data?].
  surface(n, m, fn, closed = false) {
    const stride = closed ? m : m + 1
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j < stride; j++) {
        const a = this.vertex(...fn(i / n, j / m, i, j))
        if (i && j < m) {
          const b = j + 1 === stride ? a - m + 1 : a + 1
          this.indices.push(a - stride, a, b - stride, b - stride, a, b)
        }
      }
    }
  }

  orb([x, y, z], [w, h, d], color, sides = 10, stacks = 6, data) {
    if (this.low) {
      sides = Math.max(4, Math.ceil(sides * 0.64))
      stacks = Math.max(3, Math.ceil(stacks * 0.6))
    }
    this.surface(
      stacks,
      sides,
      (u, v) => {
        const f = u * Math.PI,
          a = v * TAU
        const q = [Math.cos(a) * Math.sin(f), Math.cos(f), Math.sin(a) * Math.sin(f)]
        const brightness = 0.76 + 0.23 * q[1] - 0.14 * q[0] + 0.08 * q[2]
        return [[x + w * q[0], y + h * q[1], z + d * q[2]], tint(color, brightness), data]
      },
      true,
    )
  }

  // Parallel transport prevents thin strands from twisting where they curve sharply.
  tube(points, radius, paint, sides = 5, data = this.paint) {
    if (this.low) sides = Math.max(3, Math.ceil(sides * 0.59))
    let normal
    let axis
    this.surface(
      points.length - 1,
      sides,
      (t, v, i, j) => {
        if (j === 0) {
          const a = points[Math.max(0, i - 1)],
            b = points[Math.min(i + 1, points.length - 1)]
          const tangent = unit(minus(b, a))
          const ref = normal || (Math.abs(tangent[0]) < 0.87 ? [1, 0, 0] : [0, 0, 1])
          axis = unit(cross(tangent, ref))
          normal = unit(cross(axis, tangent))
        }
        const angle = v * TAU
        const r = typeof radius === 'function' ? radius(t, i) : radius
        const off = plus(mul(normal, Math.cos(angle) * r), mul(axis, Math.sin(angle) * r))
        const color = typeof paint === 'function' ? paint(t, i) : paint
        return [
          plus(points[i], off),
          tint(color, 0.84 + 0.16 * Math.cos(angle)),
          typeof data === 'function' ? data(t, i) : data,
        ]
      },
      true,
    )
  }

  build() {
    const geometry = new BufferGeometry()
    for (const [name, array] of [
      ['position', this.p],
      ['color', this.c],
      ['ink', this.data],
    ]) {
      geometry.setAttribute(name, new Float32BufferAttribute(array, 3))
    }
    geometry.setIndex(this.indices)
    geometry.computeBoundingSphere()
    return geometry
  }
}

export const scalar = (value) => ({ value })

export function painted(name, uniforms, header, body, fragment) {
  const mat = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false })
  mat.name = name
  mat.customProgramCacheKey = () => name
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    if (fragment) shader.fragmentShader = fragment(shader.fragmentShader)
    shader.vertexShader = ('attribute vec3 ink;\n' + header + '\n' + shader.vertexShader).replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' + body,
    )
  }
  return mat
}
