import { mix } from '../../art/palette.js'

const limbs = [
  [
    [0, 0, 18],
    [2, 7, 13],
    [14, 19, 13],
    [14, 31, 11],
    [7, 43, 10.5],
    [10, 53, 10],
    [28, 71, 8.5],
    [27, 84, 8],
    [21, 99, 7.1],
    [24, 117, 6.3],
    [37, 139, 4.7],
    [35, 151, 3.5],
    [47, 170, 2.5],
    [47, 181, 0.6],
  ],
  [
    [8, 45, 7.5],
    [0, 58, 6.2],
    [-12, 66, 5.2],
    [-26, 69, 4.2],
    [-31, 78, 3.7],
    [-46, 84, 3.2],
    [-64, 85, 1.9],
    [-75, 94, 0.36],
  ],
  [
    [-32, 79, 3.1],
    [-32, 94, 2.75],
    [-27, 105, 1.93],
    [-34, 110, 0.43],
  ],
  [
    [-12, 67, 2.8],
    [-9, 77, 2.2],
    [-2, 83, 1.42],
    [-3, 95, 0.26],
  ],
  [
    [22, 99, 4.8],
    [11, 109, 4.3],
    [-8, 115, 3.5],
    [-13, 125, 2.3],
    [-30, 133, 1.8],
    [-36, 144, 0.33],
  ],
  [
    [-7, 115, 2.7],
    [-2, 129, 2.3],
    [-7, 140, 1.63],
    [-7, 152, 0.66],
  ],
  [
    [35, 150, 3.4],
    [28, 159, 2.9],
    [17, 165, 2.1],
    [15, 177, 0.52],
  ],
  [
    [36, 138, 4.3],
    [46, 140, 3.92],
    [57, 151, 3.2],
    [74, 150, 2.56],
    [80, 153, 2.35],
    [85, 162, 1.77],
    [97, 171, 0.43],
  ],
  [
    [74, 150, 2.4],
    [92, 138, 1.38],
    [106, 140, 0.42],
  ],
  [
    [27, 79, 6.8],
    [43, 84, 5.9],
    [57, 94, 5.2],
    [68, 94, 4.2],
    [82, 98, 3.9],
    [101, 91, 3.38],
    [114, 91, 2.1],
    [132, 95, 1.73],
    [149, 92, 0.4],
  ],
  [
    [57, 95, 3.9],
    [56, 110, 3.12],
    [65, 119, 2.4],
    [71, 130, 1.5],
    [81, 132, 0.33],
  ],
  [
    [113, 91, 1.8],
    [118, 102, 1.2],
    [133, 114, 0.38],
  ],
  [
    [37, 82, 4.8],
    [51, 69, 3.47],
    [70, 67, 2.86],
    [78, 59, 1.7],
    [97, 60, 0.5],
  ],
  [
    [26, 117, 3.5],
    [36, 119, 3.1],
    [50, 117, 2.4],
    [60, 122, 0.28],
  ],
]
const blooms = [
  [-44, 84, -76, 93, 21],
  [-49, 83, -46, 90, 17],
  [-31, 92, -31, 111, 17],
  [-12, 68, -6, 91, 18],
  [-29, 133, -53, 137, 22],
  [-25, 131, -29, 148, 20],
  [-6, 140, -8, 152, 22],
  [17, 165, 9, 171, 21],
  [36, 151, 39, 178, 20],
  [47, 170, 65, 172, 18],
  [77, 151, 93, 164, 22],
  [92, 139, 113, 141, 21],
  [75, 132, 82, 128, 19],
  [58, 112, 56, 115, 17],
  [102, 92, 104, 103, 20],
  [125, 96, 132, 115, 16],
  [131, 95, 147, 92, 23],
  [68, 68, 65, 72, 17],
  [80, 59, 102, 57, 21],
  [11, 110, 14, 121, 16],
  [48, 141, 47, 145, 18],
  [77, 94, 76, 92, 19],
]

function petal(b, x, y, size) {
  const { ctx, r } = b
  let a = r(0, 6.28)
  ctx.moveTo(x + 0.26 * size * Math.cos(a), y + 0.26 * size * Math.sin(a))
  for (let j = 0; j < 5; j++) {
    const start = a + 0.19,
      end = a + 1.12
    const l = size * r(0.93, 1.38)
    a += Math.PI * 0.4
    ctx.bezierCurveTo(
      x + l * Math.cos(start),
      y + l * Math.sin(start),
      x + l * Math.cos(end),
      y + l * Math.sin(end),
      x + 0.23 * size * Math.cos(a),
      y + 0.23 * size * Math.sin(a),
    )
  }
  ctx.closePath()
}
function maple(b, x, y, size) {
  const { ctx, r } = b
  const a = r(-1.9, 1.9)
  ctx.moveTo(x, y)
  for (let j = -4; j <= 4; j++) {
    const u = a + j * 0.39,
      l = (j % 2 ? 0.35 : 1.32 - 0.135 * Math.abs(j)) * size
    ctx.lineTo(x + l * Math.sin(u), y + l * Math.cos(u))
  }
  ctx.closePath()
}
// Let the first wet mark bleed into torn fibres. The darker ground stays inside
// the sprays so the crown ends in individual petals and leaves, never a flat pad.
function wash(b, x, y, rx, ry) {
  const { ctx, near, d, r } = b
  const cut = near ? 21 : d ? 32 : 15
  const phase = r(0, Math.PI * 2)
  for (let i = 0; i < cut; i++) {
    const a = (i * Math.PI * 2) / cut + phase
    const t = r(0.65, 1.15) + 0.16 * Math.cos(3 * a - phase)
    const dx = rx * Math.cos(a) * t,
      dy = ry * Math.sin(a) * t
    if (i) ctx.lineTo(x + dx, y + dy + dx * 0.18)
    else ctx.moveTo(x + dx, y + dy + dx * 0.18)
  }
  ctx.closePath()
}

function crown(b, item, colors, back) {
  const { d, near, season, at, r, rng, dark, winter, begin, finish, twig, leaf } = b
  const [x0, h0, x, h, radial] = item,
    [ox, oy] = at(x0, h0),
    [cx, cy] = at(x, h)
  const rad = radial * r(0.93, 1.16)
  const sprays = []
  const branches = !d ? 3 : near ? 7 : 4
  const bend = cx > ox ? 1 : -1
  begin()
  for (let i = 0; i < branches; i++) {
    const a = i * 2.4 + r(-0.25, 0.25),
      len = Math.sqrt((i + 1) / branches) * rad
    const u = cx + Math.cos(a) * len,
      v = cy + Math.sin(a) * len * 0.7
    const elbowX = ox + (u - ox) * 0.51 + r(-3, 3),
      elbowY = oy + (v - oy) * 0.54 + r(-6, 2)
    twig(ox, oy, elbowX, elbowY, u, v, r(0.8, 1.83))
    if (near || (d && winter && i % 2)) {
      const mx = 0.25 * (ox + u) + elbowX * 0.5,
        my = 0.25 * (oy + v) + elbowY * 0.5
      twig(mx, my, u - 2, my + r(0, 9), u + bend * r(2, 11), v + r(2, 9), r(0.65, 1.26))
      twig(
        u - 0.08 * (u - ox),
        v - 0.08 * (v - oy),
        u + bend * 3,
        v,
        u + bend * r(2, 8),
        v + r(-5, 6),
        0.75,
      )
    }
    sprays.push([u, v])
  }
  finish(back ? b.heart : dark)
  if (!winter) {
    // Broken washes leave glimpses of the darker twigs among the flowers.
    for (let k = 0; k < (d ? 2 : 1); k++) {
      begin()
      if (near) {
        for (const [u, v] of sprays) {
          const dx = (cx - u) * 0.15,
            dy = (cy - v) * 0.13 + (k - 0.57) * rad * 0.24
          wash(b, u + dx, v + dy, rad * r(0.33, 0.63), rad * r(0.23, 0.45))
        }
      } else {
        wash(
          b,
          cx + k * 2.5,
          cy + rad * (0.18 * k - 0.09),
          rad * (k ? 0.94 : 1.14),
          rad * (k ? 0.64 : 0.82),
        )
      }
      const opacity = b.inkScale ? (near ? 0.39 : 0.63) : near ? 0.75 : 0.91
      finish(colors[k + (back ? 0 : 1)], opacity)
    }
  }
  if (!d && winter) {
    begin()
    for (const [u, v] of sprays) leaf(u, v, 5, 2.5, 4)
    finish(colors[2])
    return
  }
  const limit = near ? 6 : d ? 4 : 2
  const accent = []
  const blossoms = season === 0 || winter
  for (let k = 0; k < limit; k++) {
    const t = k / (limit - 1)
    const n = winter ? (near ? 5 : 2) : near ? 26 - k : d ? (k === 0 ? 4 : 3) : 2
    begin()
    for (let j = 0; j < n; j++) {
      const [u, v] = sprays[Math.floor(rng() * sprays.length)]
      const dx = winter ? r(-2.2, 3.5) : (rng() + rng() - 1) * rad * 0.76
      const dy = winter ? r(-0.4, 3) : (t - 0.5) * rad * 0.49 + (rng() + rng() - 1) * rad * 0.65
      const px = u + dx,
        py = v + dy
      const s = (near ? r(1.1, 3.42) : r(2.6, 5.8)) * (1.09 - t * 0.38) * (winter ? 0.8 : 1)
      if (near && rng() < 0.48 && blossoms) {
        petal(b, px, py, s)
        if (s > 1.45 && k >= 2) accent.push([px, py])
      } else if (d && season === 2 && rng() < 0.56) maple(b, px, py, s * (near ? 1.48 : 1.05))
      else leaf(px, py, s * r(-1.9, 1.96), s * r(-0.8, 1.8), s * r(0.57, 1.6), r(-0.45, 0.55))
    }
    const index = Math.round(t * 5)
    finish(colors[Math.max(0, index - (back && k < limit - 1 ? 1 : 0))], back ? 0.87 : 0.97)
  }
  if (accent.length) {
    begin()
    for (const [x, h] of accent) leaf(x - 0.68, h, 1.42, 0.24, 1.18)
    finish(b.inkScale ? b.dark : winter ? b.p.gold : colors[0])
  }
  if (winter && near) {
    begin()
    for (const [x, h] of sprays) leaf(x - 2.7, h + 1.85, r(2, 6), r(-0.78, 0.69), r(0.6, 1.6), 0.37)
    finish(b.snow, 0.97)
  }
}
function pigments(b) {
  const { p, n, season, inkScale: ink, tone } = b
  if (ink) {
    // Keep the underpainting neutral. Reserve colour for single sprays of
    // blossom or the sunlit tips of maple leaves, leaving white paper between.
    if (season === 1) return ink
    if (season === 2)
      return [
        ink[0],
        ink[1],
        ink[2],
        tone('#8b725b', '#544942'),
        tone('#bb8053', '#996247'),
        tone('#d6b689', '#a69476'),
      ]
    if (season === 3)
      return [
        ink[1],
        ink[2],
        tone('#ad4b48', '#a9504d'),
        tone('#d58277', '#b16a62'),
        tone('#e7bab0', '#ae8e89'),
        b.snow,
      ]
    return [ink[2], ink[3], ink[4], tone('#cd8c83', '#aa6d66'), tone('#e9c9bd', '#b09186'), b.snow]
  }
  const base = [
    ['#913c41', '#b9545c', '#e77d78', '#f7a39c', '#ffcab6', '#fff4dd'],
    ['#143f35', '#235840', '#3c7744', '#5c904d', '#8bad53', '#cad374'],
    ['#722325', '#a72e21', '#c73a1b', '#ed5917', '#fb9626', '#ffd16e'],
    ['#761931', '#982339', '#bc1c2c', '#dd342d', '#f26150', '#ff9676'],
  ][season]
  return base.map((c, i) =>
    mix(mix(c, p.bloom, 0.08), i < 3 ? p.deep : p.mist, n * (season === 1 ? 0.68 : 0.34)),
  )
}
export function flower(b) {
  const colors = pigments(b)
  for (let i = 1; i < 9; i++) b.wood(limbs[i], true)
  for (let i = 0; i < 8; i++) crown(b, blooms[i], colors, true)
  b.wood(limbs[0])
  for (let i = 9; i < limbs.length; i++) b.wood(limbs[i])
  for (let i = 8; i < blooms.length; i++) crown(b, blooms[i], colors, false)
}
