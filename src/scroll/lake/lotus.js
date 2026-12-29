import { mix } from '../../art/palette.js'
import { riverBrush } from './brush.js'

const tau = Math.PI * 2
const { cos, sin } = Math

function pigments(b) {
  if (b.inkWash) {
    const { c, tint, season } = b
    const dry = season === 2
    const leaves = [
      c.ink,
      tint('#363c39', '#172123'),
      tint('#57605a', '#293639'),
      dry ? tint('#8e8068', '#514d44') : tint('#818980', '#435254'),
      dry ? tint('#bd9d71', '#786d56') : tint('#b9bdb0', '#687675'),
    ]
    return {
      leaves,
      vein: mix(leaves[4], c.ivory, 0.37),
      petals: [c.slate, tint('#786364', '#695557'), tint('#dcb2a7', '#a3837b'), c.ivory, c.white],
    }
  }
  const tones = [
    ['#193e3a', '#31604c', '#548052', '#88a753', '#bdc366'],
    ['#0c3033', '#174f47', '#34775d', '#65985e', '#abc565'],
    ['#232f30', '#4b4630', '#88622a', '#bc8737', '#e4ac43'],
    ['#19293a', '#33434a', '#68553b', '#968065', '#beb69a'],
  ][b.season]
  const leaves = tones.map((c, i) =>
    b.tint(c, ['#091622', '#0d2c36', '#1e4754', '#467477', '#729477'][i]),
  )
  return {
    leaves,
    vein: mix(leaves[4], b.c.ivory, 0.41),
    petals: ['#8f2147', '#c5375b', '#ee6882', '#ffb5bc', '#fff6de'].map((c, i) =>
      b.tint(c, ['#591d3b', '#9b3656', '#dc6987', '#f3a8b7', '#f3eddf'][i]),
    ),
  }
}

function stem(b, x, y, u, v, w = 2.2, bend = 4, broken = false) {
  const { ctx, leaves, ink, stroke, vein, r } = b
  b.glint(x - 1.2, y + 0.8, w * 5, 1.96, leaves[0], 0.64)
  b.glint(x + 1.7, y + 1.31, w * 4.2, 0.77, b.c.ivory, 0.85)
  if (broken) {
    const mx = (u + x) * 0.5 + bend,
      my = v - 16
    ink(
      [
        [x, y],
        [x - bend, y - 12, mx - 4, my + 8, mx, my],
        [u, v],
      ],
      leaves[0],
      w + 0.94,
    )
    ink(
      [
        [x - 1, y],
        [x - bend - 1, y - 12, mx - 4, my + 9, mx, my + 0.3],
        [u, v],
      ],
      leaves[3],
      w * 0.62,
    )
    ink(
      [
        [mx, my],
        [mx + 3, my - 6],
      ],
      leaves[2],
      w * 0.49,
    )
    return
  }
  ink(
    [
      [x, y],
      [x + bend, y + (v - y) * 0.54, u, v],
    ],
    leaves[0],
    w + 0.6,
  )
  ink(
    [
      [x - 0.52, y],
      [x + bend - 0.52, y + (v - y) * 0.54, u - 0.6, v],
    ],
    leaves[2],
    w * 0.65,
  )
  ink(
    [
      [x - 0.74, y],
      [x + bend - 0.74, y + (v - y) * 0.54, u - 0.83, v],
    ],
    vein,
    0.35,
    0.78,
  )
  ctx.beginPath()
  for (let j = 0; j < 12; j++) {
    const t = r(0.08, 0.94),
      l = (j % 2 ? -1 : 1) * w * 0.52
    const dx = (1 - t) ** 2 * x + 2 * t * (1 - t) * (x + bend) + t * t * u + l
    const dy = y + (v - y) * (t + 0.08 * t * (1 - t))
    ctx.moveTo(dx, dy)
    ctx.lineTo(dx + l * 0.51, dy - 0.84)
  }
  stroke(leaves[0], 0.48, 0.65)
}

// A leaf is a fluted shallow cup. Its rolled perimeter and branching veins share
// the same radial chart, including the dog-eared sectors of last year's leaves.
function leaf(b, x, y, rx, squash, tilt, tone, aged = false) {
  const { ctx, c, leaves, vein, fill, stroke, wash, r, rng, oval, paint, ink, season } = b
  const phase = r(-3, 3),
    split = r(0.42, 2.77),
    opening = aged ? r(0.42, 0.92) : r(0.13, 0.64)
  const ry = rx * squash,
    alpha = aged ? 0.94 : 0.985
  const n = aged ? 82 : 64
  const tornAt = r(0.11, 0.9)
  const point = (a, t, jag = 1) => {
    const m = 1 + 0.046 * sin(5 * a + phase) + 0.066 * cos(3 * a + phase) + 0.027 * sin(13 * a + phase)
    const u = t * m * jag
    return [
      u * rx * cos(a),
      u * ry * sin(a) - t * t * rx * (0.047 * sin(4 * a + phase) + 0.029 * cos(7 * a) + 0.06),
    ]
  }
  const rim = Array.from({ length: n + 1 }, (_, i) => {
    const a = split + ((tau - opening) * i) / n
    const tear = aged && Math.abs(i / n - tornAt) < 0.037
    return point(a, 1, tear ? r(0.4, 0.65) : aged && rng() < 0.14 ? r(0.68, 0.95) : r(0.982, 1.014))
  })
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  const root = [-rx * 0.076, ry * 0.1]
  const k = Math.min(tone + 1, 4)
  const lip = mix(leaves[1], leaves[0], 0.44)
  paint([root, ...rim.map(([u, v]) => [u, v + rx * 0.062])], lip, leaves[0], 0.74, alpha)
  paint(
    [root, ...rim],
    wash(-0.68 * rx, -ry, rx * 0.31, ry, leaves[k], leaves[tone], lip),
    leaves[0],
    0.62,
    alpha,
  )
  ctx.save()
  ctx.clip()
  for (let j = 0; j < 16; j++) {
    const a = ((j + r(-0.19, 0.19)) / 16) * tau
    const [u, v] = point(a, 1.1)
    const [u2, v2] = point(a + 0.17, 1.09)
    paint([root, [u, v], [u2, v2]], j % 3 ? leaves[0] : vein, null, 0, r(0.021, 0.115))
    ink([root, [u * 0.58, v * 0.69 - ry * 0.14, u, v]], vein, j % 2 ? 0.46 : 0.65, r(0.27, 0.73))
    for (const side of [-1, 1]) {
      const [ex, ey] = point(a + 0.12 * side, 0.98)
      const t = r(0.45, 0.7)
      ink(
        [
          [u * t, v * t - ry * 0.08],
          [u * 0.79, v * 0.82, ex, ey],
        ],
        vein,
        0.34,
        0.47,
      )
    }
  }
  for (let j = 0; j < (aged ? 34 : 14); j++) {
    const a = r(0, tau),
      [u, v] = point(a, r(0.54, 1.04))
    oval(u, v, r(0.32, aged ? 2.5 : 1.15), r(0.21, aged ? 1.46 : 0.77), leaves[0], r(0.15, 0.57), a)
  }
  if (!aged && season !== 3) {
    for (let i = 0; i < 3; i++) {
      const [u, v] = point(r(0, tau), r(0.21, 0.66)),
        w = i ? r(0.7, 1.42) : r(1.53, 2.22)
      oval(u + 0.34, v + 0.75, w, w * 0.61, leaves[0], 0.7)
      oval(u, v, w * 0.95, w * 0.6, c.ivory, 0.53)
      oval(u - w * 0.3, v - w * 0.33, w * 0.48, w * 0.25, c.white, 0.92, -0.23)
    }
  }
  ctx.restore()
  oval(...root, rx * 0.047, rx * 0.021, vein, 0.77)
  for (let j = 1; j < n; j += 7) {
    const sy = rim[j][1]
    if (sy > 0 && season !== 3) continue
    ink(
      rim.slice(j, j + 5),
      season === 3 ? c.snow : vein,
      season === 3 ? 1.45 : 0.62,
      season === 3 ? 0.9 : 0.63,
    )
  }
  ctx.restore()
}

function petal(b, x, y, dx, dy, width, tint, lean = 0) {
  const { ctx, paint, ink, wash, petals, c } = b
  const l = Math.hypot(dx, dy)
  const nx = (-dy / l) * width,
    ny = (dx / l) * width
  const pt = (t, s) => [x + t * dx + nx * s, y + t * dy + ny * s]
  const far = pt(1, lean * 0.21)
  const top = pt(0.921, lean * 0.39 - 0.085)
  const deep = tint === 2 ? 2 : 1
  const color = wash(
    x,
    y,
    ...far,
    petals[deep],
    petals[tint === 0 ? 2 : 3],
    petals[tint === 2 ? 4 : 3],
    petals[4],
    petals[2],
  )
  const outline = [
    [x, y],
    [...pt(0.09, -0.78), ...pt(0.58, -0.76 + lean), ...pt(0.83, -0.21 + lean * 0.61)],
    [...top, ...far],
    [...pt(0.76, 0.46 + lean), ...pt(0.37, 0.75 + lean * 0.7), ...pt(0.2, 0.36)],
    [...pt(0.03, 0.23), x, y],
  ]
  paint(outline, color, petals[1], 0.38)
  ctx.save()
  ctx.clip()
  for (let j = -2; j <= 2; j++) {
    const u = j / 2
    ink(
      [
        pt(0.03, 0.01),
        [
          ...pt(0.34, u * 0.61 + lean),
          ...pt(0.69, u * 0.34 + lean),
          ...pt(0.98, u * 0.12 + lean * 0.23),
        ],
      ],
      j % 2 ? petals[1] : c.white,
      0.36,
      j % 2 ? 0.32 : 0.65,
    )
  }
  ctx.restore()
  ink(
    [pt(0.15, -0.35), [...pt(0.54, -0.73 + lean), ...pt(0.85, -0.14 + lean * 0.62)]],
    petals[4],
    0.51,
    0.82,
  )
  ink([pt(0.85, -0.16 + lean * 0.61), [...top, ...far]], petals[1], 0.58, 0.67)
}

function bud(b, x, y, z, tilt) {
  const { ctx, leaves, ink, paint, wash, local } = b
  local(x, y, z, () => {
    ctx.rotate(tilt)
    petal(b, 0, 0, 0, -33, 14, 0, 0.1)
    petal(b, 0.5, 0, -3.2, -27, 14, 1, -0.27)
    petal(b, 1, 0, 5.5, -28, 10.4, 0, -0.1)
    paint(
      [
        [-2, 1],
        [-10, -3, -8, -11, -10, -15],
        [-4, -10, 0, -8, 0, -0.4],
      ],
      wash(-6, -14, -3, 1, leaves[3], leaves[0]),
      leaves[0],
    )
    paint(
      [
        [0, 1],
        [-1, -6, 5, -7, 9, -14],
        [7, -5, 5, -2, 0, 1],
      ],
      leaves[2],
      leaves[0],
    )
    ink(
      [
        [0, -1],
        [4, -4, 6, -8],
      ],
      leaves[4],
      0.66,
    )
  })
}

function flower(b, x, y, z, tilt, white = false) {
  const { ctx, local, oval, c, r, ink } = b
  const a = white
    ? {
        ...b,
        petals: b.inkWash
          ? [c.ink, c.slate, c.cloud, c.white, c.snow]
          : [c.red, c.bronze, c.ivory, c.white, '#fff6e8'],
      }
    : b
  local(x, y, z, () => {
    ctx.rotate(tilt)
    // Back bowl, then raised inner petals, pollen and the low, open front lip.
    for (let i = -4; i <= 4; i++) {
      const k = Math.abs(i)
      petal(a, 0, -2.2, 9.6 * i, -41 + 1.95 * k * k + r(-3, 3), r(14, 18), 1, r(-0.31, 0.29))
    }
    for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
      petal(a, -0.4, -3, i * 9, -30 + 2.36 * i * i + r(-2, 2), r(13, 18), 2, -i * 0.105)
    }
    for (let j = 0; j < 24; j++) {
      const angle = (j * tau) / 24,
        u = cos(angle) * r(7.3, 10.9),
        v = -12 + sin(angle) * 3.4 + r(-1, 0.8)
      ink(
        [
          [0, -4],
          [u * 0.76, -4.2, u, v],
        ],
        c.gold,
        0.75,
      )
      oval(u, v, 0.79, 1.05, j % 3 ? c.gilt : c.lemon, 0.98, angle)
    }
    oval(0, -11, 5.34, 2.41, c.gilt)
    for (let j = 0; j < 7; j++) oval(r(-3.7, 3.7), r(-11.9, -10.3), 0.53, 0.52, c.bronze)
    for (const i of [-1, 1]) {
      petal(a, 0, -1.1, 41 * i, -4.9, 14, 0, i * 0.28)
      petal(a, 0, -0.7, 26 * i, -13.8, 15, 1, i * 0.17)
      petal(a, 0, -1.1, 17 * i, -2.2, 12, 0, i * 0.36)
    }
    petal(a, -2, 0, 5, -9.7, 12, 1, 0.16)
    ink(
      [
        [-10, 0.7],
        [-2, 2, 8, 0],
      ],
      b.leaves[0],
      1.07,
    )
  })
}

function pod(b, x, y, z, tilt) {
  const { c, ctx, paint, ink, oval, wash, leaves, local, vein, season, r } = b
  local(x, y, z, () => {
    ctx.rotate(tilt)
    ctx.scale(r(0.84, 1.05), r(0.84, 1.07))
    paint(
      [
        [-2, 0],
        [-9, -3, -12, -13],
        [-11, -16],
        [11, -16],
        [12, -10, 9, -3, 2, 0],
      ],
      wash(-11, -5, 10, -5, leaves[0], leaves[3], leaves[2], leaves[0]),
      leaves[0],
      0.92,
    )
    for (let j = -4; j <= 4; j++)
      ink(
        [
          [j * 0.6, -1.3],
          [j * 2.2, -7, j * 2.6, -13],
        ],
        j % 2 ? vein : leaves[0],
        0.59,
        0.74,
      )
    oval(0, -14.6, 11.87, 4.94, leaves[0])
    oval(-0.34, -14.9, 11.2, 4.63, wash(0, -19, 0, -10, leaves[2], leaves[3], vein))
    for (let i = -1; i <= 1; i++) {
      for (let j = -2 + Math.abs(i); j <= 2 - Math.abs(i); j++) {
        const u = j * 4 + i * 0.9 + r(-0.48, 0.48),
          v = -14.95 + i * 2.37 + r(-0.51, 0.51)
        const size = r(0.64, 1.08)
        oval(u, v, 1.65 * size, 1.07 * size, vein, 0.84)
        oval(u, v - 0.21, 1.42 * size, 0.9 * size, leaves[0])
        if (season < 2) oval(u + 0.1, v - 0.58, 0.94, 0.62, leaves[4])
      }
    }
    if (season >= 2) {
      for (let k = 0; k < 5; k++) {
        const u = r(-11, 10)
        ink(
          [
            [u, -12],
            [u * 0.71 + r(-0.37, 0.95), -8, u * 0.68, -5.9],
          ],
          leaves[0],
          0.46,
          0.69,
        )
      }
    }
    if (season === 3)
      ink(
        [
          [-11, -16],
          [-1, -22, 10, -16],
        ],
        c.snow,
        2.8,
      )
  })
}

function dragonfly(b, x, y, scale) {
  const { local, ctx, paint, ink, c, oval } = b
  local(x, y, scale, () => {
    ctx.rotate(-0.18)
    for (const s of [-1, 1]) {
      paint(
        [
          [-1, 0],
          [8 * s, -7, 14 * s, -7, 15 * s, -4],
          [14 * s, -2, 7 * s, -3, 0, 1],
        ],
        c.white,
        c.ink,
        0.48,
        0.79,
      )
      paint(
        [
          [0, 0],
          [9 * s, -2, 13 * s, 2, 14 * s, 3],
          [8 * s, 5, 5 * s, 1, 0, 1],
        ],
        c.ivory,
        c.bronze,
        0.51,
        0.77,
      )
      ink(
        [
          [0, 0],
          [14 * s, -4],
        ],
        c.bronze,
        0.53,
      )
      ink(
        [
          [0, 0],
          [11 * s, 2],
        ],
        c.bronze,
        0.47,
      )
    }
    ink(
      [
        [-14, -9],
        [-8, -8, -4, -1, 0, 0],
      ],
      c.red,
      1.8,
    )
    ink(
      [
        [-13, -9],
        [-9, -9, -4, -2, 0, -0.5],
      ],
      c.rose,
      0.68,
    )
    oval(1, 0, 2.62, 1.38, c.ember)
    oval(3.6, 0.4, 1.25, 1.34, c.shadow)
    ink(
      [
        [1, 1],
        [3, 4],
      ],
      c.ink,
      0.53,
    )
  })
}

export function lotus(ctx, options) {
  const b = riverBrush(ctx, options)
  Object.assign(b, pigments(b))
  const { season, c, r, rng, leaves, glint, ink, paint } = b
  const autumn = season === 2,
    winter = season === 3,
    summer = season === 1,
    old = season >= 2
  // Keep small wakes clear of the caller's transparent baseline.
  for (let i = 0; i < 94; i++) {
    const x = r(-216, 215),
      y = r(-45, -3.2)
    glint(x, y, r(2, 21), r(0.4, 1.4), i % 4 ? leaves[0] : c.ivory, r(0.18, 0.62))
  }
  const pads = [
    [-209, -36, 27],
    [-165, -47, 38],
    [-106, -51, 28],
    [-66, -38, 40],
    [-7, -51, 36],
    [37, -44, 33],
    [95, -46, 39],
    [148, -51, 29],
    [196, -36, 36],
    [-178, -23, 37],
    [-121, -32, 43],
    [-26, -25, 47],
    [53, -24, 46],
    [118, -23, 39],
    [163, -26, 29],
  ]
  const surface = (ps, front = false) => {
    for (const [x, y, w] of ps) {
      if (winter && rng() < 0.67) continue
      const width = w * r(0.83, 1.04)
      glint(x, y + 6, width * 1.12, width * 0.37, leaves[0], 0.57)
      leaf(b, x, y, width, r(0.18, 0.29), r(-0.116, 0.113), front ? 1 : 2, old && rng() < 0.83)
    }
  }
  surface(pads.slice(0, 9))
  // Long, flexing petioles lift some leaves above the surface.
  for (const [x, y, u, v, w, t] of [
    [-159, -37, -176, -76, 40, -0.24],
    [2, -42, 16, -79, 45, 0.29],
    [161, -37, 167, -70, 44, 0.13],
    [-68, -27, -48, -55, 38, -0.12],
  ]) {
    if (winter && x === 2) continue
    const high = old ? v + 11 : v
    stem(b, x, y, u, high, 2.38, r(-8, 6))
    leaf(b, u, high, w, r(0.35, 0.48), t, old ? 1 : 3, old)
  }
  if (!winter) {
    stem(b, -124, -46, -142, -96, 1.89, -5)
    if (summer) flower(b, -142, -96, 0.58, -0.33, true)
    else if (autumn) pod(b, -142, -96, 0.83, -0.61)
    else bud(b, -142, -96, 0.73, -0.27)
  }
  for (const [x, y, u, v, z, t] of [
    [-200, -32, -200, -101, 0.61, -0.56],
    [-29, -42, -27, -123, 0.82, 0.3],
    [30, -30, 51, -96, 0.76, 0.28],
    [162, -31, 199, -98, 0.87, 0.62],
  ]) {
    const folded = old && x !== -29
    const h = folded ? v + 23 : v
    stem(b, x, y, u, h, z * 2.64, r(-8, 11), folded)
    if (winter && (x === 30 || x === 162)) continue
    if (old || x === 30) pod(b, u, h, z, folded ? t + 1.55 : t)
    else bud(b, u, h, z, t)
  }
  surface(pads.slice(9), true)
  for (const [x, y, u, v, z, t] of [
    [-91, -18, -87, -117, 1.05, -0.11],
    [83, -20, 99, -101, 0.89, 0.18],
    [157, -22, 140, -75, 0.56, -0.1],
  ]) {
    const h = old ? v + 7 : v
    const broken = winter || (autumn && x === 157)
    stem(b, x, y, u, h, z * 2.93, r(-10, 11), broken)
    if (old && (x !== -91 || winter)) pod(b, u, h, z * 1.04, broken ? t + 1.77 : t - 0.23)
    else if (!summer && !autumn && x === 157) bud(b, u, h, 0.76, 0.28)
    else flower(b, u, h, z * (autumn ? 0.55 : summer ? 1 : 0.78), t, autumn)
    for (let k = 0; k < 4; k++) glint(x + r(-7, 7), y + 1 + r(-1, 2), r(1, 8), 0.63, c.gilt, 0.61)
  }
  // Rolled outer leaf, stray reeds and a little red dragonfly.
  for (const x of [-204, -188, 194, 202, 209]) {
    const dy = r(25, 62),
      y = r(-17, -10),
      dx = r(-18, 18)
    paint(
      [
        [x, y],
        [x + dx * 0.38, y - dy * 0.88, x + dx, y - dy],
        [x + dx * 0.43 + 5, y - dy * 0.75, x + 1.4, y],
      ],
      leaves[1],
      leaves[0],
      0.6,
    )
    ink(
      [
        [x + 1, y],
        [x + dx * 0.34 + 2, y - dy * 0.78, x + dx, y - dy],
      ],
      leaves[3],
      0.55,
    )
  }
  if (!old) dragonfly(b, -18, -153, 0.91)
  if (autumn) dragonfly(b, 94, -114, 0.86)
}
