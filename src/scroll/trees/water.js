import { mix } from '../../art/palette.js'

const limbs = [
  [
    [0, 0, 18],
    [-1, 6, 14],
    [4, 17, 12],
    [6, 37, 11],
    [20, 56, 10],
    [26, 73, 10],
    [25, 90, 9],
    [33, 105, 7.2],
    [38, 130, 6.3],
    [52, 149, 5.1],
    [53, 161, 4],
    [72, 181, 0.83],
  ],
  [
    [23, 69, 6],
    [11, 82, 5.4],
    [4, 99, 4.3],
    [-6, 107, 3.5],
    [-17, 127, 2.5],
    [-31, 134, 1.25],
    [-43, 134, 0.46],
  ],
  [
    [-5, 107, 3.5],
    [-4, 122, 2.7],
    [-3, 143, 2.4],
    [-14, 151, 1.32],
    [-27, 153, 0.37],
  ],
  [
    [32, 108, 5.2],
    [22, 137, 4.2],
    [24, 152, 3.8],
    [14, 166, 2.43],
    [2, 170, 0.35],
  ],
  [
    [50, 147, 3.5],
    [42, 160, 3],
    [44, 175, 2.22],
    [31, 186, 0.55],
  ],
  [
    [29, 94, 6.8],
    [43, 99, 5.4],
    [57, 111, 4.53],
    [72, 123, 4.3],
    [92, 128, 3.1],
    [112, 128, 2.3],
    [128, 124, 0.4],
  ],
  [
    [73, 124, 3.55],
    [79, 136, 3],
    [95, 149, 2.26],
    [108, 153, 2],
    [120, 151, 0.6],
  ],
  [
    [51, 145, 3.87],
    [70, 163, 3.6],
    [84, 166, 2.6],
    [94, 165, 1.9],
    [106, 158, 0.28],
  ],
  [
    [57, 111, 3.4],
    [65, 108, 3.1],
    [72, 109, 2.63],
    [90, 118, 0.45],
  ],
]
const veils = [
  [-40, 134, -1, 84],
  [-20, 124, -1, 80],
  [-23, 153, -1, 69],
  [-6, 151, 1, 75],
  [2, 168, -1, 75],
  [28, 182, -1, 49],
  [41, 177, 1, 57],
  [122, 126, 1, 106],
  [105, 129, 1, 97],
  [115, 151, 1, 94],
  [93, 164, 1, 61],
  [89, 117, 1, 76],
  [67, 161, 1, 62],
  [64, 177, 1, 67],
  [26, 153, 1, 47],
  [42, 157, 1, 48],
]

function tresses(b, palette, item, back) {
  const { ctx, at, d, near, r, rng, winter, leaf, twig, begin, finish, stroke } = b
  const [u, h, dir, height] = item,
    [x, y] = at(u, h)
  const total = near ? 9 : d ? 5 : 3
  const strands = []
  const curve = r(0.65, 1.17)
  for (let i = 0; i < total; i++) {
    const a = r(-7, 12),
      span = r(1, 26) * dir
    const dx = r(3, 20) * curve,
      swing = r(1.45, 4.4) * dir
    const length = height * r(0.37, 1.12),
      offset = r(-1.3, 1.3)
    const line = (t) => [
      x + span + dx * t ** 1.45 + swing * Math.sin(t * 5 + offset) + dir * t * 3,
      y + a - t * length,
    ]
    strands.push({ line, length })
  }
  // Lower leaves hang apart. Upper tendrils merge into narrow ink washes.
  if (!winter) {
    begin()
    for (const s of strands) {
      const [a, h] = s.line(0),
        [u, v] = s.line(0.66)
      leaf(a, h + 3, u - a, v - h, r(4, 10), dir * 0.62)
    }
    finish(palette[back ? 1 : 2], near ? 0.44 : 0.72)
  }
  begin()
  for (const s of strands) {
    const [u, v] = s.line(0)
    twig(x, y - 1.6, (x + u) * 0.5, v + 6.3, u, v, near ? 1.06 : 1.43)
  }
  finish(winter ? b.heart : palette[0])
  begin()
  for (const s of strands) {
    ctx.moveTo(...s.line(0))
    const n = near ? 13 : d ? 6 : 3
    for (let k = 1; k <= n; k++) ctx.lineTo(...s.line(k / n))
  }
  stroke(winter ? b.sap : palette[1], near ? 0.37 : d ? 0.7 : 1.2, winter ? 0.82 : 0.98)
  if (!d && !winter) return
  const groups = d === 2 ? 5 : 3
  for (let k = 0; k < groups; k++) {
    begin()
    for (let i = k; i < total; i += groups) {
      const { line, length } = strands[i]
      const count = winter ? 3 : Math.round(length / (near ? 3.16 : 6.1)) + 1
      // One brush path per mid-distance spray. Retrace the thin spine so the
      // willow leaves keep their individual silhouettes when reduced to pixels.
      if (d === 1 && !winter) {
        ctx.moveTo(...line(0))
        for (let j = 0; j < count; j++) {
          const [u, v] = line(j / count)
          const dy = r(5.2, 10.4)
          const dx = (j % 2 ? -0.42 : 0.84) * dy + dir * 1.9
          ctx.lineTo(u, v)
          ctx.quadraticCurveTo(u + dx * 0.78 - 2.6, v - dy * 0.34, u + dx, v - dy)
          ctx.quadraticCurveTo(u + dx * 0.78 + 2.6, v - dy * 0.36, u, v)
        }
        for (let j = count - 2; j >= 0; j--) ctx.lineTo(...line(j / count))
        continue
      }
      for (let j = 0; j < count; j++) {
        const t = Math.max(0, j / count - 0.02)
        const [u, v] = line(t)
        const l = r(4, 10) * (1 - t * 0.35)
        const lean = ((j % 2 ? -0.5 : 0.78) + 0.38 * dir) * r(0.26, 1.04)
        if (winter) {
          leaf(u - 1, v, 3.5, -0.34, 1.5)
        } else leaf(u, v, lean * l + 1, -l, r(0.93, near ? 2.66 : 3.83) * (1 - t * 0.31), -lean * 0.95)
      }
    }
    const c = k / (groups - 1)
    finish(winter ? b.ice : palette[Math.round(c * 3) + (back ? 0 : 1)], r(0.78, 1))
  }
  if (winter) return
  for (let c = 0; c < (near ? 4 : 2); c++) {
    begin()
    for (let j = 0; j < (near ? 22 : 3); j++) {
      const s = strands[Math.floor(rng() * strands.length)]
      const [u, v] = s.line(rng() * 0.14),
        a = r(-1, 1)
      leaf(u - 4, v, r(-4, 8), a * 9, r(1.8, 4.5), 0.55)
    }
    finish(palette[c + (back ? 0 : 1)], 0.76)
  }
}
export function willow(b) {
  const { season, p, n } = b
  const green =
    season === 2
      ? ['#57412a', '#98602e', '#b08937', '#d3a747', '#f4cc70']
      : season === 1
        ? ['#103b32', '#19523a', '#317651', '#539750', '#a1bb64']
        : ['#264c34', '#426932', '#619545', '#9cb745', '#d6d685']
  const colors = b.inkScale
    ? [
        b.dark,
        b.inkScale[2],
        b.inkScale[3],
        b.inkScale[4],
        season === 2 ? b.tone('#b59b73', '#706c5d') : b.inkScale[5],
      ]
    : green.map((c, i) => mix(c, i < 3 ? p.deep : p.jade, n * 0.76))
  for (let i = 1; i <= 4; i++) b.wood(limbs[i], true)
  for (let i = 0; i < 7; i++) tresses(b, colors, veils[i], true)
  b.wood(limbs[0])
  for (let i = 5; i < limbs.length; i++) b.wood(limbs[i])
  for (let i = 7; i < veils.length; i++) tresses(b, colors, veils[i], false)
}

function spray(b, colors, origin, angle, length, back) {
  const { ctx, d, r, rng, near, leaf, begin, finish, stroke } = b
  const [x, y] = origin
  const reach = Math.cos(angle) * length
  const point = (t) => [x + reach * t, y + length * t * (Math.sin(angle) + 0.43 * (1 - t))]
  const pairs = near ? 5 : back ? 2 : 3
  begin()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x + reach * 0.5, y + length * (Math.sin(angle) + 0.43) * 0.5, ...point(1))
  stroke(colors[1], d ? 0.66 : 1)
  const nodes = []
  begin()
  for (let i = 0; i < pairs; i++) {
    const [u, v] = point(0.23 + (0.74 * i) / (pairs - 1))
    const side = i % 2 === 0 ? 1 : -1
    const dx = (reach > 0 ? 1 : -1) * r(3, 10),
      dy = side * r(4, 11)
    b.twig(u, v, u + dx * 0.65, v + dy * 0.77, u + dx, v + dy, 0.88)
    nodes.push([u + dx, v + dy])
  }
  finish(colors[0])
  for (let c = 0; c < (d ? 3 : 1); c++) {
    begin()
    for (const [u, v] of nodes) {
      const count = near ? 3 : d ? 2 : 3
      for (let j = 0; j < count; j++) {
        const a = angle + r(-1.35, 0.72) * Math.sign(reach)
        const l = r(9, 21) * (0.72 + length / 150) * (1 - c * 0.08)
        const dx = Math.cos(a) * l * 1.14
        const dy = (Math.sin(a) - 0.46) * l
        leaf(u + r(-1, 1), v + r(-0.8, 0.8), dx, dy, l * r(0.13, 0.25), Math.sign(dx) * r(0.35, 1.25))
      }
    }
    finish(colors[c + (back ? 1 : 0)], c ? 0.85 : 0.98)
  }
  if (b.winter) {
    begin()
    for (const [u, v] of nodes) if (rng() < 0.79) leaf(u - 2, v + 1, Math.sign(reach) * 8, r(-3, 4), 1.9)
    finish(b.snow, 0.96)
  }
}

export function bamboo(b) {
  const { ctx, p, at, n, r, dark, near, begin, finish, stroke } = b
  const colors = b.inkScale || [dark, p.pine, mix(p.leaf, dark, 0.36), mix(p.green, p.ochre, 0.24)]
  const canes = [
    [-4, -42, 158, 4],
    [5, 64, 160, 3.3],
    [2, 37, 187, 5.7],
    [-5, -2, 178, 6.2],
  ]
  for (let i = 0; i < canes.length; i++) {
    const [from, to, height, base] = canes[i]
    const sway = r(-9, 10),
      [u] = at(to, height)
    const x = (t) => from + (u - from) * t + sway * Math.sin(t * Math.PI)
    const count = i === 2 ? 9 : 8
    const back = i < 2
    const stems = []
    for (let j = 0; j < count; j++) {
      const a = j / count,
        c = (j + 1) / count
      const x0 = x(a),
        y0 = a * height,
        x1 = x(c),
        y1 = c * height
      const w = base * (0.53 - 0.34 * a)
      const gradient = ctx.createLinearGradient(x0 - w, y0, x0 + w, y0 - ((x1 - x0) * w * 2) / (y1 - y0))
      gradient.addColorStop(0, colors[0])
      gradient.addColorStop(0.26, colors[back ? 2 : 1])
      gradient.addColorStop(0.7, colors[back ? 3 : 2])
      gradient.addColorStop(1, colors[0])
      begin()
      ctx.moveTo(x0 - w, y0 - 0.5)
      ctx.lineTo(x0 + w, y0 - 0.5)
      ctx.lineTo(x1 + w * 0.96, y1)
      ctx.lineTo(x1 - w * 0.95, y1)
      finish(gradient)
      begin()
      ctx.moveTo(x1 - w - 0.62, y1 + 0.73)
      ctx.quadraticCurveTo(x1, y1 - 2.2, x1 + w + 0.64, y1 + 0.85)
      stroke(colors[0], 1.46)
      begin()
      b.leaf(x1 - w, y1, w * 2.11, 0.05, 0.72, -1.47)
      finish(b.inkScale ? colors[5] : mix(p.ochre, p.green, 0.68), 0.89 - 0.32 * n)
      if (near) {
        begin()
        for (let k = 0; k < 3; k++) {
          const t = r(-0.72, 0.72)
          b.leaf(x0 + w * t, y0 + 1, (x1 - x0) * 0.88, (y1 - y0) * 0.91, 0.22)
        }
        finish(colors[3], 0.62)
      }
      if (j >= (back ? 2 : 1) && (j + i) % 3 !== 1) {
        const side = (i + j) % 2 ? -1 : 1
        stems.push([
          [x1, y1],
          side > 0 ? r(0.12, 0.63) : Math.PI - r(0.23, 0.77),
          r(22, 39) * (1 - a * 0.27),
        ])
      }
    }
    for (const [o, a, len] of stems) spray(b, colors, o, a, len, back)
  }
}
