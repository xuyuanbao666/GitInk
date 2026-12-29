import { Brush, TAU, lerp, tint } from './brush.js'

const { cos, sin, abs, sqrt, PI, pow } = Math
const graphite = 0x263d45,
  tile = 0x36555b,
  gilt = 0xd5994e
const granite = 0x838d8a,
  plaster = 0xf3e2b9,
  vermilion = 0xa6422e
const pillar = 0x793329,
  timber = 0x5b3222,
  ink = 0x242629
const light = 0xeabd78,
  copper = 0xa96532
const snow = [3, 1, 0],
  pane = [4, 1, 0],
  lamp = [5, 1, 0]
const samples = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const at = ([x, y, z], dx, dy, dz) => [x + dx, y + dy, z + dz]

function block(b, p, w, h, d, c, cap) {
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]
  const top = corners.map(([x, z]) => at(p, (w * x) / 2, h / 2, (d * z) / 2))
  const low = top.map((q) => at(q, 0, -h, 0))
  b.quad(...top, c, cap)
  b.quad(...low, tint(c, 0.39))
  for (let j = 0; j < 4; j++) {
    const next = (j + 1) % 4
    b.quad(low[j], low[next], top[next], top[j], tint(c, [0.85, 0.63, 0.95, 0.76][j]))
  }
}

function lantern(b, p, r) {
  b.tube([p, at(p, 0, -r * 2.48, 0)], r * 0.096, copper, 4)
  b.orb(at(p, 0, -r * 1.43, 0), [r, r * 1.19, r], 0xff6e1e, 8, 5, lamp)
  b.tube([at(p, 0, -r * 0.21, 0), at(p, 0, -r * 0.45, 0)], r * 0.51, gilt, 7)
  b.tube([at(p, 0, -r * 2.45, 0), at(p, 0, -r * 2.8, 0)], r * 0.52, gilt, 7)
  b.tube([at(p, 0, -r * 2.8, 0), at(p, 0, -r * 3.57, 0)], r * 0.16, vermilion, 5)
}

const oct = (r, y, i) => [r * cos(((i + 0.5) * TAU) / 8), y, r * sin(((i + 0.5) * TAU) / 8)]

function octStack(b, levels) {
  b.surface(
    levels.length - 1,
    8,
    (_, v, i, j) => {
      const [r, y, c, data] = levels[i]
      return [oct(r, y, j), tint(c, 0.87 - 0.18 * cos(TAU * v + 0.38)), data]
    },
    true,
  )
}

function drum(b, r, y, h, level, detail) {
  const base = r * 1.138
  octStack(b, [
    [base, y - 0.33, graphite],
    [base, y - 0.19, copper],
    [base * 1.02, y - 0.14, gilt],
    [base * 1.02, y, timber],
    [r, y + 0.027, tile],
    [r, y + 0.096, vermilion],
    [r, y + h * 0.92, pillar],
    [r, y + h, ink],
  ])
  for (let j = 0; j < 8; j++) {
    const pos = (u, v, scale = 1.018) =>
      lerp(oct(r * scale, y + v * h, j), oct(r * scale, y + v * h, j + 1), u)
    const face = (x0, y0, x1, y1, scale, c, data) => {
      b.quad(pos(x0, y0, scale), pos(x1, y0, scale), pos(x1, y1, scale), pos(x0, y1, scale), c, data)
    }
    if (!detail) {
      for (let i = 0; i < 3; i++) {
        const u = 0.118 + i * 0.268
        face(u, 0.188, u + 0.222, 0.774, 1.023, light, pane)
      }
      face(0.077, 0.644, 0.923, 0.692, 1.033, timber)
      face(-0.01, 0.255, 1.01, 0.309, 1.118, gilt)
      continue
    }
    face(0.05, 0.04, 0.95, 0.95, 1.004, plaster)
    face(0.077, 0.076, 0.923, 0.896, 1.017, ink)
    for (let i = 0; i < 3; i++) {
      const u = 0.118 + i * 0.268
      face(u, 0.188, u + 0.222, 0.774, 1.029, light, pane)
    }
    face(0.077, 0.644, 0.923, 0.692, 1.033, timber)
    b.tube([pos(0, -0.01), pos(0, 1.081)], 0.109, vermilion, 6)
    b.tube([pos(0, 0.892), pos(0, 1.013)], 0.15, gilt, 6)
    // Cantilevered balcony and octagonal red balustrades.
    for (let i = 0; i < 3; i++) {
      const u = i / 3
      b.tube([pos(u, 0.017, 1.116), pos(u, 0.307, 1.116)], 0.044, pillar, 4)
    }
    face(-0.01, 0.122, 1.01, 0.177, 1.118, vermilion)
    face(-0.01, 0.255, 1.01, 0.31, 1.118, gilt)
    if (!level && !(j % 2)) lantern(b, pos(0.09, 0.91, 1.21), 0.142)
  }
}

function pagodaRoof(b, r, y, h, level, detail) {
  // Lifting only the corners gives the eaves a deep, concave silhouette.
  const rows = [
    [1.01, -0.074, graphite],
    [1.014, -0.046, gilt],
    [1.012, 0.004, gilt],
    [0.99, 0.007, graphite],
    [0.79, 0.123, tile],
    [0.614, 0.332, 0x28434c],
    [0.44, 0.633, graphite],
    [level === 4 ? 0.03 : 0.32, 1, tile],
  ]
  function point(i, q, j) {
    const [radius, height] = rows[i]
    const rise = 0.31 * pow(abs(q - 0.5) * 2, 2.53) * pow(radius, 2.27)
    const dist = r * radius
    return lerp(oct(dist, y + h * (height + rise), j), oct(dist, y + h * (height + rise), j + 1), q)
  }
  octStack(b, [
    [r * 0.61, y - 0.27, timber],
    [r * 0.76, y - 0.216, 0x425554],
    [r * 0.89, y - 0.07, ink],
  ])
  for (let j = 0; j < 8; j++) {
    b.surface(rows.length - 1, detail ? 6 : 4, (t, v, i, k) => {
      const n = 0.8 + 0.22 * sin(1.7 * j) + 0.03 * k + 0.06 * (k % 2)
      const c = rows[i][2]
      return [point(i, v, j), tint(c, n), i > 2 ? [3, 0.8, 0] : undefined]
    })
    b.surface(1, detail ? 6 : 4, (t, v, i) => [
      i ? point(0, v, j) : lerp(oct(r * 0.56, y - 0.15, j), oct(r * 0.56, y - 0.15, j + 1), v),
      ink,
    ])
    if (!detail) {
      b.surface(4, 1, (t, v, i) => [at(point(i + 3, 0, j), 0.067 * v, 0.023, 0.067 * v), gilt])
      continue
    }
    const ridge = rows.map((_, i) => point(i, 0, j)).slice(2)
    const p0 = ridge[0]
    b.tube(
      [mulXZ(p0, 1.065, 0.197), mulXZ(p0, 1.03, 0.047), ...ridge],
      (t) => 0.073 - 0.047 * t,
      gilt,
      4,
    )
    b.tube([at(p0, 0, -0.069, 0), at(p0, 0, -0.364, 0)], 0.017, copper, 3)
    b.tube([at(p0, 0, -0.348, 0), at(p0, 0, -0.48, 0)], (t) => 0.048 + t * 0.061, gilt, 6)
    for (let i = 1; i < 6; i++) {
      const tileLine = rows.map((_, k) => point(k, i / 6, j)).slice(3)
      b.surface(tileLine.length - 1, 1, (t, v, k) => [
        at(tileLine[k], v * 0.038 - 0.019, 0.026, 0.019 - v * 0.038),
        tint(0x668889, 0.81),
        snow,
      ])
    }
  }
}
function mulXZ([x, y, z], s, h) {
  return [x * s, y + h, z * s]
}

export function pagoda(detail = true) {
  const b = new Brush()
  octStack(b, [
    [4.54, -2.34, graphite],
    [4.54, 0.04, granite],
    [4.49, 0.23, 0xb7bab0],
    [4.067, 0.23, granite],
    [4.048, 0.868, granite],
    [4.249, 0.916, 0xb3b9ad],
    [4.249, 1.103, granite],
    [3.116, 1.103, graphite],
  ])
  let y = 1.36
  for (let level = 0; level < 5; level++) {
    const r = 3.16 - 0.296 * level
    const h = 4.62 - 0.31 * level
    drum(b, r, y, h * 0.59, level, detail)
    pagodaRoof(b, r * 1.673, y + h * 0.59, h * 0.444, level, detail)
    y += h
  }
  const top = y + 4.11
  octStack(b, [
    [0.69, y - 0.224, ink],
    [0.646, y + 0.352, gilt],
    [0.403, y + 0.726, graphite],
    [0.25, y + 0.795, copper],
    [0.072, y + 3.66, gilt],
    [0.012, top, copper],
  ])
  if (detail)
    for (let i = 0; i < 6; i++) {
      const h = y + 0.87 + 0.32 * i
      const r = 0.52 - 0.046 * i
      octStack(b, [
        [r * 0.52, h - 0.17, graphite],
        [r, h - 0.018, copper],
        [r, h + 0.055, gilt],
        [r * 0.51, h + 0.088, gilt],
      ])
    }
  b.orb([0, y + 3.197, 0], [0.256, 0.36, 0.256], gilt, 9, 5)
  return { geometry: b.build(), height: top }
}

function roof(b, x, y, z, w, d, h, detail = true) {
  // A tiled gable with a raised ridge and sweeping swallowtail finials.
  const profile = [
    [0, 0.956, tile],
    [0.2, 0.785, graphite],
    [0.48, 0.43, tile],
    [0.72, 0.202, graphite],
    [0.902, 0.087, tile],
    [1, 0.073, 0x425e63],
    [1, 0.013, 0xb39767],
    [1, -0.038, ink],
  ]
  function point(i, u, side) {
    const [depth, rise] = profile[i]
    const curve = 0.186 * pow(abs(u), 3.36) * (0.62 + depth)
    return [x + u * w * (0.825 + 0.175 * depth), y + h * (rise + curve), z + side * depth * d]
  }
  for (let s of [-1, 1]) {
    b.surface(profile.length - 1, detail ? 12 : 8, (t, v, i, j) => {
      const brightness = 0.99 - 0.16 * v + 0.114 * (j % 2) - 0.086 * s
      return [point(i, v * 2 - 1, s), tint(profile[i][2], brightness), i < 6 ? snow : undefined]
    })
    if (detail)
      for (let j = 1; j < 24; j++) {
        const u = j / 12 - 1
        b.surface(5, 1, (t, v, i) => [at(point(i, u, s), v * 0.043, 0.024, 0), 0x60807b, snow])
      }
    b.surface(1, detail ? 12 : 8, (t, v, i) => [
      i ? point(7, v * 2 - 1, s) : [x + (v * 2 - 1) * w * 0.76, y - 0.1, z],
      timber,
    ])
    for (let side of [-1, 1]) {
      const edge = samples(5, (t) => point(Math.round(5 * t), side, s))
      const e = edge[edge.length - 1]
      if (detail)
        b.tube([...edge, at(e, w * 0.031 * side, h * 0.114, s * 0.066)], h * 0.044, 0x6b6961, 5)
      b.surface(5, 1, (t, v, i) => {
        const [a, u, q] = edge[i]
        return [[a, u - (u - y + 0.05) * v, q], v ? timber : plaster]
      })
    }
  }
  if (!detail) {
    const ridge = samples(6, (t) => at(point(0, t * 2 - 1, 1), 0, h * 0.048, 0))
    b.tube(ridge, h * 0.077, 0x515351, 4, snow)
    return
  }
  const line = samples(12, (t) => at(point(0, t * 2 - 1, 1), 0, h * 0.048, 0))
  b.tube(line, h * 0.081, 0x515351, 7, snow)
  for (let s of [-1, 1]) {
    const a = line[s > 0 ? 12 : 0]
    b.tube(
      [
        at(a, -s * 0.116, 0, 0),
        at(a, 0.151 * s, 0.013, 0),
        at(a, 0.24 * s, 0.213, 0),
        at(a, 0.313 * s, 0.286, 0),
      ],
      (t) => h * (0.088 - 0.076 * t),
      copper,
      5,
    )
  }
}

function masonry(b, detail) {
  // Staggered stone courses extend into a bank instead of hovering over a slope.
  block(b, [0, -1.273, 0], 9.47, 2.979, 6.29, 0x515b57)
  if (!detail) return
  block(b, [0, 0.19, 0], 9.781, 0.163, 6.508, 0x777d79, snow)
  for (const side of [-1, 1]) {
    for (const axial of [true, false]) {
      const width = axial ? 9.585 : 6.37
      const point = (x, y, d) => (axial ? [x, y, side * (3.166 + d)] : [side * (4.746 + d), y, x])
      for (let row = 0; row < 6; row++) {
        const u = -width * 0.5
        const y = 0.107 - row * 0.447
        let x = u
        for (let j = 0; x < width / 2 - 0.041; j++) {
          const len = 1.289 + 0.241 * sin(j * 7 + row * 3)
          const x1 = Math.min(width * 0.5, x + (!j && row % 2 ? len * 0.46 : len))
          const brightness = 0.93 - 0.063 * row + 0.116 * cos(j * 2 + row * 7)
          const d = 0.035 + 0.023 * cos(row * 2 + j * 3)
          b.quad(
            point(x, y, d),
            point(x1, y, d),
            point(x1, y - 0.424, d),
            point(x, y - 0.424, d),
            tint(granite, brightness),
          )
          b.quad(
            point(x, y, 0),
            point(x1, y, 0),
            point(x1, y, d),
            point(x, y, d),
            tint(0xa4ab9b, brightness),
          )
          x = x1 + 0.018
        }
      }
    }
  }
}

function moonWindow(b, s, detail) {
  const point = (u, v, w = 0) => [s * (4.548 + w), 1.919 + v, u]
  if (!detail) {
    const strip = (x, y, u, v, c, d = 0) =>
      b.quad(point(x, y, d), point(x, v, d), point(u, v, d), point(u, y, d), c)
    for (const j of [-1, 1]) {
      strip(-2.51, 1.2 * j - 0.087, 2.51, 1.2 * j + 0.087, timber)
      strip(2.35 * j - 0.093, -1.41, 2.35 * j + 0.093, 1.41, vermilion)
    }
    const disc = samples(10, (t) => point(0.883 * cos(TAU * t), 0.883 * sin(TAU * t)))
    for (let i = 0; i < 10; i++) b.tri(point(0, 0), disc[i], disc[i + 1], timber)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        b.quad(
          point(0.04 * i, 0.04 * j, 0.02),
          point(0.04 * i, 0.637 * j, 0.02),
          point(0.452 * i, 0.452 * j, 0.02),
          point(0.622 * i, 0.04 * j, 0.02),
          0xd6a862,
          pane,
        )
      }
    return
  }
  const ring = samples(20, (t) => point(0.827 * cos(TAU * t), 0.827 * sin(TAU * t)))
  for (let j = 0; j < 20; j++) b.tri(point(0, 0), ring[j], ring[j + 1], 0xd6a862, pane)
  b.tube(ring, 0.089, timber, 6)
  for (let i = -2; i <= 2; i++) {
    const u = i * 0.28,
      l = sqrt(0.686 - u * u)
    b.tube([point(u, -l, 0.034), point(u, l, 0.034)], 0.035, timber, 4)
    if (i) b.tube([point(-l, u, 0.034), point(l, u, 0.034)], 0.027, pillar, 4)
  }
  for (let j of [-1, 1]) {
    block(b, point(2.355 * j, 0.01), 0.182, 2.949, 0.181, vermilion)
    block(b, point(1.314 * j, 0.01), 0.137, 2.951, 0.085, timber)
  }
  block(b, point(0, -1.221), 0.173, 0.289, 4.938, timber)
  block(b, point(0, 1.19), 0.211, 0.145, 4.976, pillar)
  b.tube(
    [point(-2.391, 1.557, 0.168), point(0, 3.104, 0.123), point(2.391, 1.557, 0.168)],
    0.087,
    timber,
    6,
  )
  b.tube([point(0, 1.597, 0.148), point(0, 3.104, 0.123)], 0.081, pillar, 6)
}

export function house(detail = true) {
  const b = new Brush()
  masonry(b, detail)
  block(b, [0, 0.372, 0], 9.69, 0.21, 6.389, 0xb2aea1, snow)
  block(b, [0, 1.88, 0], 8.98, 3.025, 4.88, plaster)
  block(b, [0, 3.329, 0], 9.674, 0.26, 5.584, timber)
  for (let s of [-1, 1]) {
    const side = s * 2.49
    moonWindow(b, s, detail)
    block(b, [0, 3.024, side], 9.314, 0.157, 0.167, vermilion)
    block(b, [0, 0.687, side], 9.314, 0.276, 0.168, timber)
    block(b, [0, 1.698, side], 1.608, 2.394, 0.17, timber)
    for (let j = -2; j <= 2; j++) {
      const x = j * 1.732
      if (!detail) {
        const box = (x0, y0, x1, y1, z, c, data) => {
          b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, data)
        }
        box(x - 0.663, 1.048, x + 0.663, 2.789, side * 1.031, j ? ink : timber)
        for (let k = -1; k <= 1; k++) {
          const cx = x + k * 0.381
          box(cx - 0.157, 1.279, cx + 0.157, 2.56, side * 1.046, j ? light : copper, pane)
        }
        box(x - 0.64, 1.874, x + 0.64, 1.971, side * 1.054, timber)
        continue
      }
      if (j) block(b, [x, 1.923, side], 1.327, 1.75, 0.149, ink)
      for (let k = -1; k <= 1; k++) {
        const cx = x + k * 0.381
        for (let n = 0; n < 2; n++) {
          const y = 1.579 + n * 0.71
          b.quad(
            [cx - 0.159, y - 0.302, side * 1.042],
            [cx + 0.159, y - 0.302, side * 1.042],
            [cx + 0.159, y + 0.302, side * 1.042],
            [cx - 0.159, y + 0.302, side * 1.042],
            j ? light : 0xc68b4a,
            pane,
          )
        }
      }
    }
    for (let i = 0; i <= 5; i++) {
      const x = i * 1.762 - 4.405
      if (!detail) {
        const z = 2.919 * s
        b.quad(
          [x - 0.109, 0.458, z],
          [x + 0.109, 0.458, z],
          [x + 0.109, 3.508, z],
          [x - 0.109, 3.508, z],
          pillar,
        )
        if (i === 1 || i === 4) b.orb([x, 2.791, 3.357 * s], [0.263, 0.318, 0.263], 0xff6e1e, 5, 3, lamp)
        continue
      }
      b.tube(
        [
          [x, 0.458, 2.919 * s],
          [x, 3.508, 2.919 * s],
        ],
        0.103,
        pillar,
        7,
      )
      b.tube(
        [
          [x, 0.462, 2.919 * s],
          [x, 0.868, 2.919 * s],
        ],
        0.153,
        granite,
        7,
      )
      if (i === 1 || i === 4) lantern(b, [x, 3.176, 3.357 * s], 0.269)
      for (const d of [-1, 1])
        b.tube(
          [
            [x, 2.57, s * 2.92],
            [x + d * 0.212, 2.811, s * 2.92],
            [x + d * 0.388, 3.016, s * 2.92],
          ],
          0.046,
          pillar,
          4,
        )
    }
    block(b, [0, 3.217, s * 3.011], 9.612, 0.194, 0.266, vermilion)
    block(b, [0, 2.962, s * 3.012], 9.605, 0.087, 0.248, gilt)
    for (let j = 0; j < 3; j++)
      block(b, [0, 0.318 - 0.161 * j, s * (3.332 + 0.259 * j)], 2.327, 0.226, 0.352, granite, snow)
  }
  roof(b, 0, 3.408, 0, 5.61, 3.769, 2.022, detail)
  return { geometry: b.build(), height: 5.962 }
}

export function gate() {
  const b = new Brush()
  for (let s of [-1, 1]) {
    for (let side = 0; side < 2; side++) {
      const x = s * (2.248 + side * 2.698)
      const top = 7.066 - side * 2.144
      // The outer pair can meet the edge of a steep, coarsely sampled terrace.
      block(b, [x, -2.686, 0], 0.989, 4.382, 1.244, 0x546666)
      block(b, [x, -0.138, 0], 1.017, 1.197, 1.296, granite)
      block(b, [x, 0.654, 0], 0.848, 0.619, 0.979, 0xabb0a1, snow)
      b.tube(
        [
          [x, 0.733, 0],
          [x, top, 0],
        ],
        0.26,
        vermilion,
        10,
      )
      b.tube(
        [
          [x, 0.81, 0],
          [x, 1.117, 0],
        ],
        0.314,
        graphite,
        10,
      )
      for (let y of [1.1, 1.314, top - 1.01, top - 0.724]) {
        b.tube(
          [
            [x, y, 0],
            [x, y + 0.089, 0],
          ],
          0.301,
          gilt,
          10,
        )
      }
    }
    block(b, [s * 3.58, 4.164, 0], 3.32, 0.784, 0.307, 0x445859)
    block(b, [s * 3.58, 3.836, 0], 3.33, 0.115, 0.42, gilt)
    roof(b, s * 3.657, 4.583, 0, 2.158, 1.062, 1.037)
    lantern(b, [s * 3.658, 3.831, 0], 0.281)
    for (let k of [-1, 1]) {
      const e = s * 2.247
      const points = [
        [e, 4.991, 0.044 * k],
        [e - s * 0.296, 5.135, 0.037 * k],
        [e - s * 0.535, 5.377, 0],
        [e - s * 0.83, 5.421, 0],
        [e - s * 1.214, 5.809, 0],
      ]
      b.tube(points, 0.097, timber, 6)
    }
  }
  block(b, [0, 6.139, 0], 5.131, 0.869, 0.494, graphite)
  block(b, [0, 5.686, 0], 5.171, 0.136, 0.564, gilt)
  block(b, [0, 6.607, 0], 5.499, 0.175, 0.569, vermilion)
  block(b, [0, 6.169, 0], 1.874, 1.054, 0.673, gilt)
  block(b, [0, 6.169, 0], 1.754, 0.941, 0.689, 0x20404a)
  for (let s of [-1, 1]) {
    const z = 0.356 * s
    for (let j of [-1, 0, 1]) {
      const w = 0.334 - j * 0.047
      const x = j * 0.46
      b.tube(
        [
          [x - w, 5.922, z],
          [x, 6.46 - abs(j) * 0.191, z],
          [x + w, 5.922, z],
        ],
        0.043,
        gilt,
        4,
        pane,
      )
    }
    lantern(b, [s * 1.532, 5.68, 0], 0.288)
  }
  roof(b, 0, 6.812, 0, 3.356, 1.669, 1.684)
  return { geometry: b.build(), height: 8.949 }
}

export function bridge() {
  const b = new Brush()
  const steps = 32
  const pathway = (t) => Math.cos((t - 0.5) * PI) * 0.9 + 0.1
  const lower = (t) => sqrt(Math.max(0, 1 - pow((t - 0.5) / 0.381, 2))) * 1.242 - 0.488
  const p = (t, y, s) => [(t - 0.5) * 6, y, s * 0.329]
  for (let s of [-1, 1]) {
    b.surface(steps, 4, (t, v, i, j) => {
      const high = pathway(t),
        low = lower(t)
      return [
        p(t, [low, low + 0.087, low + 0.122, high - 0.084, high][j], s),
        [0x455760, 0xbab9a9, granite, granite, 0xd2cdb4][j],
      ]
    })
    // Follow the polygonal arch exactly, with separate stone voussoirs.
    for (let i = 3; i < steps - 3; i++) {
      const t0 = i / steps,
        t1 = (i + 1) / steps
      const a = lower(t0),
        z = lower(t1)
      const edge = (u, d) => p(t0 + (t1 - t0) * u, a + (z - a) * u + d, s * 1.013)
      const tone = 0.73 + 0.17 * sin(i * 5.286)
      b.quad(
        edge(0.005, 0.006),
        edge(0.969, 0.006),
        edge(0.95, 0.098),
        edge(0.05, 0.098),
        tint(0xb9b7a1, tone),
      )
      b.quad(edge(0, 0.099), edge(1, 0.099), edge(1, 0.108), edge(0, 0.108), graphite)
    }
    const medallion = (r, a) => [r * cos(a), 0.89 + r * sin(a), s * 0.341]
    b.tube(
      samples(18, (t) => medallion(0.083, TAU * t)),
      0.011,
      0xbb9854,
      4,
    )
    for (let i = 0; i < 16; i++) {
      const a = (TAU * i) / 16,
        z = (TAU * (i + 1)) / 16
      b.tri(medallion(0, 0), medallion(0.083, a), medallion(0.083, z), graphite)
      b.tri(
        [0, 0.89, s * 0.348],
        [0.068 * cos(a), 0.89 + 0.068 * sin(a), s * 0.348],
        [0.035 * cos(z), 0.89 + 0.035 * sin(z), s * 0.348],
        0xdaae65,
      )
    }
    const rail = samples(16, (t) => p(t, pathway(t) + 0.184, s))
    const base = samples(16, (t) => p(t, pathway(t) + 0.058, s))
    b.tube(rail, 0.021, 0xafa48b, 6, snow)
    b.tube(base, 0.016, 0xb6b091, 5)
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      const top = pathway(t)
      block(b, p(t, top + 0.104, s), 0.05, 0.24, 0.064, granite)
      b.orb(p(t, top + 0.24, s), [0.037, 0.041, 0.044], 0xb19064, 6, 3, snow)
      block(b, p(t, top + 0.024, s), 0.077, 0.031, 0.081, 0x787f76, snow)
      if (i % 4 === 0) {
        b.tube([p(t, top + 0.194, s), p(t, top + 0.194, s * 1.289)], 0.012, pillar, 4)
        lantern(b, p(t, top + 0.194, s * 1.266), 0.056)
      }
    }
  }
  b.surface(steps, 1, (t, v, i) => [
    p(t, pathway(t), v * 2 - 1),
    tint(0xb3b3ac, 0.915 + 0.074 * (i % 2)),
    snow,
  ])
  for (let i = 0; i < steps * 2; i++) {
    const t = i / (steps * 2),
      k = Math.floor(i * 0.5) / steps
    const y = pathway(k) + (pathway(k + 1 / steps) - pathway(k)) * (i % 2) * 0.5 + 0.002
    b.quad(p(t, y, -1), p(t, y, 1), p(t + 0.0008, y, 1), p(t + 0.0008, y, -1), 0x7c837e, snow)
  }
  b.surface(steps, 1, (t, v) => [p(t, lower(t), v * 2 - 1), graphite])
  for (let s of [-1, 1]) {
    block(b, [s * 2.712, -0.258, 0], 0.555, 0.596, 0.799, granite, snow)
  }
  return { geometry: b.build(), height: 1, width: 6 }
}

export function boat() {
  const b = new Brush()
  const hull = (t, s, k) => [
    (0.876 - 0.734 * pow(abs(t * 2 - 1), 2.358)) * s * (0.571 + 0.46 * k),
    -0.256 + 0.793 * k + pow(abs(t * 2 - 1), 3.67) * 0.519,
    (t - 0.5) * 8.12,
  ]
  for (let s of [-1, 1]) {
    b.surface(12, 3, (t, v, i, j) => [hull(t, s, v), [ink, timber, 0x85432a, copper][j]])
    b.tube(
      samples(12, (t) => hull(t, s, 1)),
      0.067,
      0xc7803e,
      5,
    )
  }
  b.surface(12, 1, (t, v) => [hull(t, v * 2 - 1, 1), 0x915737])
  for (const t of [0, 1]) b.quad(hull(t, -1, 0), hull(t, 1, 0), hull(t, 1, 1), hull(t, -1, 1), timber)
  // Bent bamboo rain shelter.
  const cover = (t, s) => [0.816 * cos(PI * s), 1.01 + 0.891 * sin(PI * s), 0.04 + 2.378 * t]
  b.surface(16, 10, (t, v, i) => [cover(t, v), i % 3 ? 0xc99953 : 0x855427])
  for (let t of [0, 0.514, 1]) {
    b.tube(
      samples(10, (s) => cover(t, s)),
      0.047,
      timber,
      4,
    )
    for (let s of [0, 1]) b.tube([cover(t, s), at(cover(t, s), 0, -0.477, 0)], 0.051, pillar, 5)
  }
  b.tube(
    [
      [0, 0.513, -0.148],
      [0, 3.091, -0.148],
    ],
    0.05,
    timber,
    7,
  )
  b.tube(
    [
      [-0.454, 2.262, -0.148],
      [0.454, 2.262, -0.148],
    ],
    0.044,
    gilt,
    6,
  )
  b.surface(8, 1, (t, v) => [
    [1.379 * t, 3.052 - 0.124 * t - 0.32 * v * (1 - t * t), -0.153 + 0.378 * t],
    tint(0xdd4928, 0.89 + 0.12 * sin(t * 9)),
    [8, 0, 1],
  ])
  for (let s of [-1, 1]) lantern(b, [s * 0.379, 2.26, -0.136], 0.155)
  b.tube(
    [
      [0, 0.565, -1.5],
      [0, 1.314, -1.49],
    ],
    (t) => 0.194 - 0.095 * t,
    0x33535a,
    7,
  )
  b.orb([0, 1.377, -1.49], [0.129, 0.148, 0.125], 0xb78056, 7, 4)
  b.tube(
    [
      [0, 1.432, -1.49],
      [0, 1.632, -1.49],
    ],
    (t) => 0.314 - 0.298 * t,
    0xc58742,
    9,
  )
  const pole = [
    [-1.519, 0.017, -0.754],
    [0.75, 1.563, -2.153],
  ]
  const grip = (t) => lerp(...pole, t)
  b.tube(pole, 0.031, timber, 5, [9, 0, 0])
  b.tube([pole[0], grip(0.175)], (t) => 0.074 - 0.04 * t, 0x703e2b, 5, [9, 0, 0])
  b.tube(
    [
      [0, 0.853, -1.5],
      [0, 0.915, -1.5],
    ],
    0.185,
    0xb06032,
    7,
  )
  for (const s of [-1, 1]) {
    const hand = grip(s < 0 ? 0.555 : 0.74)
    const elbow = [s * 0.161, 1.065, -1.555]
    b.tube(
      [[s * 0.095, 1.265, -1.509], elbow, hand],
      (t) => 0.084 - 0.036 * t,
      0x41696e,
      5,
      (t) => [9, t, 0],
    )
    b.orb(hand, [0.043, 0.057, 0.041], 0xd29563, 5, 3, [9, 1, 0])
  }
  for (const end of [0, 1]) {
    const z = cover(end, 0)[2]
    for (let i = 0; i < 10; i++)
      b.tri([0, 0.646, z], cover(end, i / 10), cover(end, (i + 1) / 10), timber)
    const p = (x, y) => [x, y, z + (end ? 0.026 : -0.026)]
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.302
      b.quad(
        p(x - 0.134, 0.873),
        p(x + 0.134, 0.873),
        p(x + 0.134, 1.39),
        p(x - 0.134, 1.39),
        0xc28538,
        pane,
      )
    }
    b.tube([p(-0.53, 1.482), p(0.53, 1.482)], 0.041, 0xe4ae64, 4)
    b.tube([p(-0.72, 0.74), p(0.72, 0.74)], 0.041, 0xe4ae64, 4)
  }
  for (let i = 2; i < b.data.length; i += 3) b.data[i] = 1
  return { geometry: b.build(), height: 3.091 }
}
