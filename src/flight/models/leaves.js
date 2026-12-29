import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { TAU, clamp } from './brush.js'

const { cos, sin, sqrt, abs } = Math

/** Two pine boughs and two blossom clusters. Each mark is a tapered ink dab.
 * R carries light, G a winter snow mask, B local variation, A leaf coverage.
 * Draw once on entry, never read pixels from a canvas or remote image.
 */
export function leafAtlas(low = false) {
  const tile = low ? 128 : 256,
    width = tile * 2
  let state = 859173
  const rng = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const data = new Uint8Array(width * width * 4)
  let left = 0,
    base = 0

  function dab(x, y, w, h, a, light, snow, scatter) {
    if (low) {
      x *= 0.5
      y *= 0.5
      w *= 0.5
      h *= 0.5
    }
    const c = cos(a),
      s = sin(a),
      rx = w * abs(c) + h * abs(s),
      ry = w * abs(s) + h * abs(c)
    const startX = Math.max(2, Math.floor(x - rx))
    const endX = Math.min(tile - 2, Math.ceil(x + rx))
    const startY = Math.max(2, Math.floor(y - ry))
    const endY = Math.min(tile - 2, Math.ceil(y + ry))
    const r = clamp(light) * 255,
      g = clamp(snow) * 255,
      b = clamp(scatter) * 255
    for (let j = startY; j <= endY; j++) {
      const dy = j - y
      let k = ((j + base) * width + left + startX) * 4
      for (let i = startX; i <= endX; i++, k += 4) {
        const dx = i - x
        const u = (dx * c + dy * s) / w,
          v = (dy * c - dx * s) / h
        const d = u * u + v * v
        if (d > 1) continue
        const coverage = Math.min(1, (1 - d) * 4.4)
        if (data[k + 3] === 0) {
          data[k] = r
          data[k + 1] = g
          data[k + 2] = b
        } else {
          data[k] += (r - data[k]) * coverage
          data[k + 1] += (g - data[k + 1]) * coverage
          data[k + 2] += (b - data[k + 2]) * coverage
        }
        data[k + 3] = Math.min(255, data[k + 3] + coverage * 255)
      }
    }
  }

  function cluster(x, y, w, h, pine, illumination) {
    const a = rng() * 0.34 - 0.17,
      alpha = rng()
    dab(x, y, w * 0.88, h * 0.79, a, illumination * 0.49, 0.09, alpha)
    const marks = []
    for (let i = 0; i < (pine ? 114 : 154); i++) {
      const t = TAU * rng(),
        r = sqrt(rng())
      const u = cos(t) * r,
        v = sin(t) * r
      const light = illumination * (0.52 - 0.3 * v - 0.071 * u) + 0.25 * rng()
      marks.push([x + u * w, y + v * h, light, 0.45 - v * 0.6 + rng() * 0.3])
    }
    marks.sort((a, b) => b[1] - a[1])
    for (const [cx, cy, light, mask] of marks) {
      const v = alpha * 0.62 + rng() * 0.38
      if (pine) {
        const stem = (cx - x) / w
        const ang = -1.58 + stem * 1.82 + rng() * 0.73 - 0.36
        const len = 4 + rng() * 6.3
        for (let i = 0; i < 4; i++) {
          const dir = ang + (i - 1.5) * 0.41
          dab(
            cx + cos(dir) * len * 0.54,
            cy + sin(dir) * len * 0.59,
            len * 0.71,
            1.4 + rng() * 0.74,
            dir,
            light + 0.19 * rng() - 0.11,
            mask,
            v,
          )
        }
      } else {
        const radius = 1.96 + rng() * 3.78
        const rotation = rng() * TAU
        dab(cx, cy, radius, radius * 0.79, rotation, light * 0.67, mask * 0.89, v)
        for (let i = 0; i < 3; i++) {
          const dir = rotation + (TAU * i) / 3
          dab(
            cx + cos(dir) * radius * 0.59,
            cy + sin(dir) * radius * 0.61,
            radius * 0.68,
            radius * 0.49,
            dir,
            light + rng() * 0.23 - 0.08,
            mask,
            v,
          )
        }
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    left = (i % 2) * tile
    base = i > 1 ? tile : 0
    const pine = i < 2
    if (pine) {
      cluster(129, 149, 81, 48, true, 0.49)
      for (let j = 0; j < 6; j++) {
        const t = (j - 2.5) / 2.5
        cluster(
          128 + 72 * t,
          123 + 22 * abs(t) + rng() * 19,
          31 + rng() * 9,
          24 + rng() * 13,
          true,
          0.5 + rng() * 0.15,
        )
      }
      for (let j = 0; j < 4; j++) {
        const t = (j - 1.5) / 1.5
        cluster(
          126 + 57 * t,
          99 + 28 * abs(t) + rng() * 10,
          35 + rng() * 9,
          28 + rng() * 11,
          true,
          0.7 + rng() * 0.13,
        )
      }
      cluster(98 + rng() * 58, 91, 33 + rng() * 14, 31, true, 0.9)
    } else {
      const lean = i === 2 ? 1 : -1
      for (let j = 0; j < 7; j++) {
        const t = (j - 3) / 3
        const y = 159 + 19 * t * lean + 12 * sin(2.41 * j) + 17 * rng()
        cluster(124 + 82 * t, y, 21 + rng() * 19, 12 + rng() * 17, false, 0.43 + 0.21 * rng())
      }
      for (let j = 0; j < 6; j++) {
        const t = (j - 2.5) / 2.5,
          dy = i === 2 ? sin(3.82 * t) : cos(4.2 * t)
        const x = 126 + 84 * t
        const y = 114 + dy * 24 + 26 * rng() + t * 18 * lean
        cluster(x, y, 23 + rng() * 15, 19 + rng() * 16, false, 0.66 + 0.18 * rng())
      }
      for (let j = 0; j < 5; j++) {
        const t = (j - 2) / 2
        const x = 116 + lean * 73 * t
        const y = 78 + 15 * t + 23 * rng() + 18 * sin(5.88 * t)
        cluster(x, y, 16 + rng() * 16, 11 + rng() * 18, false, 0.88 + 0.08 * rng())
      }
      for (let j = 0; j < 9; j++) {
        const t = (j - 4) / 4
        const x = 126 + lean * 91 * t
        const y = 57 + 42 * rng() + t * 22
        cluster(x, y, 7 + rng() * 9, 5 + rng() * 11, false, 0.91 + 0.12 * rng())
      }
      for (let k = 0; k < 240; k++) {
        const x = 17 + rng() * 222
        const y = 36 + rng() * 169 + (x - 126) * lean * 0.176
        dab(x, y, 1.3 + rng() * 2.1, 1.1 + rng() * 1.4, TAU * rng(), 0.62 + 0.42 * rng(), rng(), rng())
      }
    }
  }
  const texture = new DataTexture(data, width, width)
  texture.name = 'Ink needles and petals'
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
