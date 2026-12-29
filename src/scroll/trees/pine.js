import { mix } from '../../art/palette.js'

// The lowest long limb reaches out over the cliff, a silhouette modelled on
// the wind-trained pines of Huangshan. Each bough carries its own needle mats.
const trunk = [
  [-1, 0, 21],
  [1, 9, 14.7],
  [10, 18, 14.2],
  [13, 30, 12.8],
  [10, 44, 12.2],
  [14, 56, 11.8],
  [27, 67, 11.5],
  [35, 79, 9.5],
  [32, 91, 10.6],
  [25, 101, 9.1],
  [26, 111, 7.8],
  [36, 124, 7.4],
  [49, 130, 6.7],
  [52, 141, 5.4],
  [48, 152, 4.8],
  [56, 164, 4.2],
  [71, 172, 3.6],
  [72, 179, 3],
  [69, 187, 1.5],
]
const boughs = [
  [
    [14, 55, 5.5],
    [4, 59, 3.5],
    [-4, 66, 2.9],
    [-17, 66, 1.8],
    [-26, 72, 0.35],
  ],
  [
    [25, 101, 5.7],
    [8, 103, 4.2],
    [-5, 97, 3.6],
    [-21, 98, 3.1],
    [-36, 105, 2.1],
    [-48, 103, 1.1],
    [-51, 109, 0.35],
  ],
  [
    [-20, 99, 2.3],
    [-18, 108, 1.7],
    [-22, 116, 0.5],
  ],
  [
    [50, 141, 4.2],
    [64, 140, 3.6],
    [79, 133, 3.2],
    [105, 134, 2.1],
    [117, 141, 1.6],
    [127, 140, 0.8],
  ],
  [
    [78, 134, 2.4],
    [83, 141, 1.5],
    [82, 150, 0.3],
  ],
  [
    [55, 163, 3.4],
    [39, 160, 3],
    [24, 164, 2.1],
    [7, 163, 1.6],
    [-4, 166, 0.76],
  ],
  [
    [70, 173, 2.9],
    [85, 169, 2.4],
    [98, 171, 1.87],
    [111, 169, 1.15],
    [114, 174, 0.4],
  ],
]
const front = [
  [
    [32, 83, 8.6],
    [49, 77, 7.1],
    [56, 70, 5.1],
    [68, 69, 4.8],
    [79, 72, 4.5],
    [95, 69, 3.8],
    [107, 72, 3.6],
    [122, 78, 3.4],
    [139, 78, 2.3],
    [152, 87, 1.3],
    [163, 88, 0.32],
  ],
  [
    [66, 70, 3.2],
    [72, 80, 2.25],
    [84, 88, 1.74],
    [84, 95, 0.5],
  ],
  [
    [107, 72, 2.15],
    [114, 82, 1.38],
    [125, 89, 0.5],
  ],
  [
    [94, 70, 2],
    [100, 62, 1.2],
    [112, 61, 0.4],
  ],
  [
    [36, 124, 4.8],
    [22, 129, 4.1],
    [13, 125, 3.3],
    [-2, 127, 2.7],
    [-11, 135, 1.57],
    [-20, 137, 0.71],
  ],
  [
    [-3, 126, 2],
    [-12, 125, 1.6],
    [-24, 120, 0.6],
  ],
  [
    [25, 102, 3.5],
    [41, 105, 2.5],
    [46, 110, 1.5],
    [63, 110, 0.55],
  ],
]
const rearPads = [
  [-47, 105, 24, 9, 1],
  [-22, 114, 32, 12, -1],
  [8, 104, 16, 9, 1],
  [124, 141, 29, 11, -1],
  [85, 150, 35, 14, 1],
  [112, 171, 26, 10, 0],
  [-3, 164, 29, 12, 1],
  [31, 166, 33, 15, -1],
]
const frontPads = [
  [166, 87, 25, 11, 0],
  [132, 91, 34, 13, -1],
  [85, 94, 41, 14, 1],
  [-25, 123, 18, 8, 1],
  [-9, 137, 36, 13, 1],
  [28, 139, 28, 12, -1],
  [63, 111, 24, 10, -1],
  [66, 181, 42, 16, 0],
]

function mat(b, colors, pad, back) {
  const { ctx, d, near, r, rng, at, begin, finish, leaf, twig, winter, snow, ice } = b
  const [ax, ay, width, height, slope] = pad
  const [x, y] = at(ax, ay)
  const w = width * r(0.9, 1.08),
    h = height * r(0.82, 1.07)
  // Twigs branch along the underside of each crown.
  begin()
  for (let i = -2; i <= 2; i++) {
    const dx = i * w * 0.34
    twig(x, y - 3.7, x + dx * 0.7, y - h * 0.28, x + dx, y + h * r(0.18, 0.47), 1.34)
  }
  finish(b.dark)
  const phase = r(-2, 2)
  const level = (f) => slope * h * 0.28 * f + 0.13 * h * Math.sin(f * 6 + phase)
  const cap = (f) => Math.sqrt(1 - f * f) * (1 + 0.15 * Math.sin(phase + f * 11))
  // Uneven, overlapping ink washes. The shade is kept under the bough.
  const steps = [10, 18, 32][d]
  for (let k = 0; k < (d ? 2 : 1); k++) {
    begin()
    for (let i = 0; i <= steps; i++) {
      const t = (i * 2) / steps - 1
      const u = x + t * w * (0.94 - k * 0.05)
      const v = y + level(t) + h * (cap(t) * r(0.63, 0.96) - 0.01 - k * 0.075)
      if (i) ctx.lineTo(u, v)
      else ctx.moveTo(u, v)
    }
    for (let i = steps; i >= 0; i--) {
      const t = (i * 2) / steps - 1
      ctx.lineTo(x + t * w * 0.94, y + level(t) - h * cap(t) * r(0.06, 0.35) + h * 0.38 * k)
    }
    finish(colors[k + (back ? 1 : 0)], k ? 0.75 : 0.96)
  }
  if (!d && !winter) return

  // A fan of brush tips is more legible at 120px than a halo of single hairs.
  const fan = (u, v, s, angle) => {
    const m = near ? 10 : 5
    ctx.moveTo(u - s * 0.48, v)
    for (let i = 0; i <= m; i++) {
      const a = angle + (i / m - 0.5) * 2.48
      const dx = Math.sin(a) * s * 1.12,
        dy = Math.cos(a) * s
      const l = r(0.75, 1.16)
      ctx.lineTo(u + dx * l, v + dy * l)
      ctx.lineTo(u + dx * 0.41, v + dy * 0.52)
    }
    ctx.lineTo(u + s * 0.48, v)
    ctx.closePath()
  }
  if (d) {
    const rows = near ? 5 : 3
    for (let k = 0; k < rows; k++) {
      const count = (near ? 12 : 5) - Math.floor(k * 0.9)
      const t = k / (rows - 1)
      begin()
      for (let j = 0; j < count; j++) {
        const u = ((j + rng()) / count) * 2 - 1
        const dx = x + u * w
        const dy = y + level(u) + h * (cap(u) * (t * 0.87 - 0.34) + r(-0.11, 0.09))
        fan(dx, dy, Math.min(near ? 6.5 : 8, h * 0.66) * r(0.76, 1.23), u * 0.85 + r(-0.37, 0.37))
      }
      finish(colors[Math.min(k + (back ? 1 : 0), 4)], k === rows - 1 ? 0.86 : 1)
    }
    if (near) {
      for (let k = 0; k < 3; k++) {
        begin()
        for (let j = 0; j < 15; j++) {
          const u = r(-0.98, 0.98)
          const a = r(0.15, 2.95) - u
          leaf(
            x + u * w,
            y + level(u) + h * cap(u) * r(-0.06, 0.86),
            Math.cos(a) * r(2, 6),
            Math.sin(a) * r(2, 6),
            r(0.12, 0.5),
          )
        }
        finish(colors[[1, 4, 5][k]], 0.84)
      }
    }
  }
  if (!winter) return
  for (const c of near ? [ice, snow] : [snow]) {
    const m = near ? 12 : 3
    begin()
    for (let j = 0; j < m; j++) {
      const u = (((j + rng() * 0.4) / m) * 2 - 1) * 0.94
      const dx = (w / m) * r(2.6, 4.8)
      const v = y + level(u) + h * cap(u) * 0.8 + (c === ice ? -0.6 : 1)
      leaf(x + u * w - dx * 0.5, v, dx, r(-1, 1) - u * 3, h * r(0.27, 0.54), 0.26)
    }
    finish(c, c === ice ? 0.92 : 0.98)
  }
}

export function pine(b) {
  const { wood, p, tone, n, winter } = b
  const colors = b.inkScale || [
    mix(b.dark, p.pine, 0.24),
    mix(p.pine, b.dark, 0.33),
    mix(p.leaf, tone('#175646', '#1a4154'), 0.48),
    mix(p.green, tone('#2e6952', '#285061'), 0.66),
    mix(p.ochre, tone('#55825b', '#43728a'), 0.75),
    winter ? b.snow : mix(p.gold, p.light, 0.18 + n * 0.12),
  ]
  for (const limb of boughs) wood(limb, true)
  for (const pad of rearPads) mat(b, colors, pad, true)
  wood(trunk)
  for (const limb of front) wood(limb)
  for (const pad of frontPads) mat(b, colors, pad, false)
}
