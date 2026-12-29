import { TAU, cross, curve, minus, mix, mul, plus, tint, unit, wash } from './brush.js'

const { sin, cos, PI, pow, abs } = Math
const ivory = 0xfffae2,
  ice = 0xb8e2db,
  jade = 0x287478,
  ink = 0x132d42
const gold = 0xe7ad51,
  yellow = 0xffdf8d,
  red = 0xd33029
const skin = 0xffd8ac
const fixed = [1, 0, 0]
const sample = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const silk = (a, v, t) =>
  tint(a, 0.86 - 0.23 * sin(v) - 0.09 * cos(v * 4 + t * 1.68) + 0.15 * sin(v * 9 - t))

// Horizontal cross sections: centre, height, depth, half-width, half-depth.
function tailor(b, levels, color, steps = 16, n = levels.length - 1, data = fixed) {
  if (b.low) steps = Math.max(7, Math.round(steps * 0.62))
  b.surface(
    n,
    steps,
    (t, v, i) => {
      const [x, y, z, w, d] = curve(levels, t)
      const a = v * TAU
      const c = typeof color === 'function' ? color(t, a, i) : silk(color, a, t)
      return [[x + cos(a) * w, y, z + sin(a) * d], c, data]
    },
    true,
  )
}

function boots(b, s) {
  const heel = 0.296 * s
  const x = -0.044 * s
  tailor(
    b,
    [
      [x, 0.002, heel, 0.057, 0.136],
      [x, 0.031, heel, 0.061, 0.128],
      [x, 0.064, heel, 0.056, 0.119],
      [x, 0.088, heel + 0.034, 0.049, 0.067],
      [x, 0.178, heel + 0.037, 0.052, 0.06],
      [x, 0.333, heel + 0.036, 0.076, 0.078],
      [x, 0.379, heel + 0.04, 0.078, 0.079],
    ],
    (t, a, i) => silk(i === 1 ? 0xac7330 : 0x132636, a, t),
    10,
  )
  b.tube(
    [
      [x, 0.049, heel - 0.118],
      [x, 0.058, heel - 0.153],
      [x, 0.083, heel - 0.16],
    ],
    (t) => 0.038 * (1 - t),
    ink,
    8,
  )
  tailor(
    b,
    [
      [x, 0.319, heel + 0.04, 0.08, 0.077],
      [x, 0.33, heel + 0.04, 0.082, 0.078],
      [x, 0.35, heel + 0.04, 0.081, 0.079],
      [x, 0.362, heel + 0.04, 0.082, 0.079],
    ],
    (t, a, i) => silk(i === 0 || i === 3 ? gold : jade, a, t),
    10,
  )
  tailor(
    b,
    [
      [x, 0.339, heel + 0.04, 0.076, 0.074],
      [x, 0.46, heel + 0.017, 0.092, 0.102],
      [x, 0.563, heel * 0.74 - 0.078, 0.103, 0.106],
      [x, 0.72, heel * 0.4 - 0.061, 0.114, 0.126],
      [x, 0.94, 0, 0.121, 0.135],
    ],
    0x2b5562,
    12,
    10,
  )
}

// The sleeves hang from the elbow and turn with the hands. Their cuff is open.
function sleeve(b, s) {
  const points =
    s < 0
      ? [
          [-0.145, 1.412, -0.137],
          [-0.29, 1.39, -0.088],
          [-0.493, 1.306, 0.008],
          [-0.622, 1.269, 0.033],
          [-0.727, 1.242, 0.048],
        ]
      : [
          [0.145, 1.405, -0.14],
          [0.293, 1.397, -0.183],
          [0.423, 1.322, -0.284],
          [0.528, 1.348, -0.358],
          [0.632, 1.426, -0.423],
        ]
  const data = [7, 0, s]
  const direction = unit(minus(points[4], points[3]))
  const width = unit(cross(direction, [0, 1, 0]))
  const up = unit(cross(width, direction))
  function panel(t, a, r = 1) {
    const center = curve(points, t)
    const axial = 0.096 + 0.034 * t + 0.038 * t * t
    const fall = 0.013 + (s < 0 ? 0.214 : 0.156) * t * t
    const wrinkle = 1 + 0.074 * sin(7 * a + 2 * t) + 0.051 * sin(4 * a - t * 3)
    const lift = sin(a) * r * wrinkle
    const y = (axial + fall) * lift - fall
    const x = axial * r * wrinkle * cos(a)
    const tangent = unit(minus(curve(points, t + 0.147), curve(points, t - 0.147)))
    const side = unit(cross(tangent, [0, 1, 0]))
    const vertical = unit(cross(side, tangent))
    const [p, q, z] = plus(center, plus(mul(vertical, y), mul(side, x)))
    return [p - 0.02 * s * t * abs(lift), q, z + 0.149 * t * t * pow(1 - lift, 2)]
  }
  function band(from, to, n, color, scale = 1) {
    b.surface(
      b.low ? Math.ceil(n * 0.65) : n,
      b.low ? 16 : 26,
      (u, v) => {
        const a = TAU * v,
          t = mix(from, to, u)
        const c = typeof color === 'function' ? color(t, u, v) : color
        const face = 0.73 + 0.32 * sin(a) + 0.16 * sin(7 * a + t * 2)
        return [panel(t, a, scale), tint(c, face), data]
      },
      true,
    )
  }
  band(0, 0.89, 14, (t) => wash(ivory, ice, t * t))
  band(0.89, 0.904, 1, yellow)
  band(0.904, 0.978, 3, (t, u, v) => wash(ink, jade, 0.46 + 0.36 * sin(12 * v * TAU)))
  band(0.978, 0.99, 1, yellow)
  band(0.99, 1, 1, ink)
  band(0.61, 1, 6, jade, 0.975)
  b.surface(1, b.low ? 16 : 26, (t, v) => [panel(1, TAU * v, mix(0.975, 1, t)), gold, data], true)
  // Twin gilt cloud scrolls follow the outside of each cuff.
  const outer = s === 1 ? 0 : PI
  for (const dir of [-1, 1]) {
    const tracery = [
      [0.894, 0.35],
      [0.81, 0.24],
      [0.774, 0.172],
      [0.709, 0.29],
      [0.691, 0.452],
      [0.723, 0.529],
      [0.75, 0.428],
      [0.71, 0.398],
    ]
    const thread = (u) => {
      const [t, a] = curve(tracery, u)
      return panel(t, outer + dir * a, 1.036)
    }
    b.tube(sample(b.low ? 11 : 18, thread), (t) => 0.007 * (1 - 0.81 * t), 0x4c8f90, 4, data)
    if (!b.low)
      b.tube(
        sample(10, (u) => panel(0.899 - u * 0.26, outer + dir * (0.61 + 0.13 * sin(u * PI)), 1.02)),
        (t) => 0.005 * (1 - 0.82 * t),
        gold,
        4,
        data,
      )
  }
  b.tube(
    sample(14, (u) => panel(0.909 - u * 0.166, outer, 1.03)),
    (t) => 0.007 * (1 - 0.52 * t),
    gold,
    4,
    data,
  )
  b.orb(panel(0.72, outer, 1.045), [0.015, 0.021, 0.016], gold, 7, 4, data)
  // Arm and fingers. One hand balances the rider, the other forms a sword seal.
  const wrist = plus(points[4], mul(direction, s > 0 ? 0.156 : 0.088))
  b.tube([...points.slice(2), wrist], (t) => 0.048 - 0.017 * t, 0x234557, 9, data)
  for (let u of [0.026, 0.066])
    b.tube(
      [plus(wrist, mul(direction, -u)), plus(wrist, mul(direction, -u + 0.012))],
      0.039,
      gold,
      9,
      data,
    )
  const palm = plus(wrist, mul(direction, 0.034))
  const handData = data
  b.orb(palm, [0.044, 0.036, 0.048], skin, 8, 4, handData)
  const right = s > 0
  for (let i = 0; i < 4; i++) {
    const d = i * 0.018 - 0.024
    const base = plus(palm, plus(mul(direction, 0.029), mul(right ? [1, 0, 0] : width, d)))
    const sealed = right && i < 2
    const first = sealed
      ? [0.01, 0.051, -0.012]
      : plus(mul(direction, right ? 0.028 : 0.041 - i * 0.0015), mul(up, right ? -0.023 : 0.006))
    const end = sealed
      ? [0.013, 0.043, -0.009]
      : plus(mul(direction, right ? -0.024 : 0.029), mul(up, right ? -0.017 : -0.01))
    b.tube(
      [base, plus(base, first), plus(plus(base, first), end)],
      (t) => 0.011 - 0.004 * t,
      skin,
      5,
      handData,
    )
  }
  b.tube(
    [palm, plus(palm, mul(width, -0.04)), plus(plus(palm, mul(width, -0.044)), mul(direction, 0.03))],
    (t) => 0.019 - 0.009 * t,
    skin,
    5,
    handData,
  )
}

function skirt(b) {
  // The silk robe opens behind into three overlapping pleated tails.
  function pleat(t, a, layer, flare = 0) {
    const k = 1 + (0.04 + 0.07 * t) * sin(12 * a + 1.5 * t) + 0.035 * cos(a * 7 - 3 * t)
    const r = (layer ? 0.157 : 0.143) + 0.077 * t + (0.17 + flare) * t * t
    const back = (sin(a) + 1) / 2
    const x = k * r * cos(a)
    const z =
      -0.039 +
      t * 0.028 +
      t * t * (0.372 + 0.277 * back) +
      (0.123 + 0.548 * t) * sin(a) * k -
      0.42 * pow(1 - back, 3) * t
    let y = 0.912 - 0.76 * t + t * t * (0.043 + back * 0.343) + 0.037 * t * t * sin(4 * a + 4 * t)
    if (layer === 1) y += 0.116 * t
    if (layer === 2) y += t * (0.121 + 0.057 * abs(cos(a)))
    return [x, y, z]
  }
  const makePanel = (layer, a0, a1, count, flare = 0) => {
    const stops = [
      0, 0.06, 0.15, 0.23, 0.3, 0.38, 0.45, 0.51, 0.6, 0.68, 0.74, 0.8, 0.87, 0.908, 0.919, 0.962, 0.979,
      1,
    ]
    if (b.low) count = Math.ceil(count * 0.63)
    const rings = b.low ? [0, 3, 6, 8, 10, 12, 14, 15, 16, 17] : stops.map((_, i) => i)
    b.surface(
      rings.length - 1,
      count,
      (_, v, ring, j) => {
        const i = rings[ring],
          t = stops[i]
        const a = mix(a0, a1, v)
        let color = layer === 0 ? wash(ink, jade, 0.8 * t) : wash(ivory, 0x71bfc1, pow(t, 2.8))
        if (layer === 2) color = wash(0x22989a, 0x173452, t)
        if (i === 14 || i === 16) color = i === 14 ? gold : yellow
        if (i === 15) color = layer === 2 ? jade : ink
        if (i === 17) color = ink
        if (layer && (j === 0 || j === count)) color = gold
        const shade = 0.76 + 0.24 * sin(12 * a + 1.5 * t) - 0.14 * cos(a) + 0.11 * sin(7 * a - t)
        return [pleat(t, a, layer, flare), tint(color, shade), [2, t, a]]
      },
      layer === 0,
    )
    if (layer && !b.low) {
      for (const edge of [a0, a1]) {
        b.tube(
          sample(24, (t) => pleat(t, edge, layer, flare)),
          0.006,
          gold,
          4,
          (t) => [2, t, edge],
        )
      }
    }
  }
  makePanel(0, 0, TAU, 80)
  for (let s of [-1, 1]) {
    const q = s < 0 ? PI : 0
    makePanel(1, q - 1.488, q + 1.484, 44, 0.112)
    makePanel(2, q - 0.6, q + 0.82, 22, 0.165)
  }
}

function sash(b) {
  const tunic = [
    [0, 0.896, -0.024, 0.168, 0.119],
    [0, 0.932, -0.037, 0.169, 0.124],
    [0, 0.983, -0.056, 0.148, 0.127],
    [0, 1.016, -0.065, 0.157, 0.13],
    [0, 1.073, -0.069, 0.161, 0.114],
    [0, 1.105, -0.079, 0.167, 0.112],
    [0, 1.241, -0.112, 0.191, 0.133],
    [0, 1.374, -0.134, 0.239, 0.141],
    [0, 1.439, -0.155, 0.228, 0.112],
    [0, 1.482, -0.182, 0.117, 0.083],
    [0, 1.506, -0.186, 0.083, 0.075],
  ]
  tailor(b, tunic, (t, a) => silk(wash(0x83b7be, ivory, Math.min(1, t * 1.3)), a, t), 28, 24)
  // Interlocking lapels and a narrow teal lining, following the torso loft.
  for (let side of [1, -1]) {
    b.surface(b.low ? 12 : 24, 6, (u, v, i, j) => {
      const [x, y, z, w, d] = curve(tunic, 1 - u * (side === 1 ? 0.334 : 0.526))
      const t = side === 1 ? 1.024 * (1 - u) : -1.024 + 1.942 * u
      const a = t + (v - 0.5) * 0.277
      const point = [x + w * sin(a), y, z - d * cos(a) - 0.013 + side * 0.006]
      return [point, j === 0 || j === 6 ? gold : j === 1 ? ink : jade, fixed]
    })
  }
  tailor(
    b,
    [
      [0, 0.89, -0.028, 0.208, 0.159],
      [0, 0.923, -0.035, 0.199, 0.157],
      [0, 0.997, -0.055, 0.178, 0.146],
      [0, 1.021, -0.061, 0.178, 0.146],
      [0, 1.062, -0.066, 0.173, 0.142],
      [0, 1.077, -0.071, 0.171, 0.138],
    ],
    (t, a, i) => silk([yellow, ink, jade, ink, 0x254a51, gold][i], a, t),
    24,
  )
  for (const s of [-1, 1]) {
    const seam = [
      [s * 0.044, 1.51, -0.188],
      [s * 0.13, 1.478, -0.166],
      [s * 0.17, 1.429, -0.094],
      [s * 0.123, 1.338, -0.005],
      [s * 0.074, 1.243, 0.022],
      [s * 0.027, 1.12, 0.029],
      [s * 0.081, 1.05, 0.035],
    ]
    b.surface(b.low ? 9 : 18, 5, (t, v, i, j) => {
      const edge = curve(seam, t)
      const w = 0.033
      return [
        [edge[0] + s * (v - 0.5) * w, edge[1] + (v - 0.5) * w, edge[2] + 0.015],
        j === 0 || j === 5 ? gold : jade,
        fixed,
      ]
    })
    b.tube(
      sample(22, (t) => curve(seam, t)),
      0.005,
      yellow,
    )
  }
  b.orb([0, 1.007, 0.108], [0.073, 0.061, 0.031], gold)
  b.orb([0, 1.01, 0.127], [0.041, 0.045, 0.023], 0x62e5cd)
  for (let k = 0; k < 18; k++) {
    const a = (TAU * k) / 18
    b.orb(
      [cos(a) * 0.183, 1.014 + sin(a * 5) * 0.017, -0.056 + sin(a) * 0.147],
      [0.009, 0.013, 0.008],
      yellow,
      5,
      3,
    )
  }
}

// A twisted, tapered fabric strip, with a narrow lining painted along both edges.
export function silkStrip(b, knots, halfradius, color, trim, phase, kind = 3) {
  const steps = b.low ? 3 : 6
  b.surface(b.low ? 17 : 33, steps, (t, v, i, j) => {
    const [x, y, z] = curve(knots, t)
    const w = halfradius * (0.84 + 0.23 * sin(2.75 * t)) * (1 - 0.85 * pow(t, 6))
    const s = v * 2 - 1
    const a = phase + 0.94 * sin(6 * t + phase) + 2.45 * t
    const d = sin(PI * v) * w * 0.32
    const p = [
      x + w * s * cos(a) + d * sin(a),
      y + w * s * sin(a) - d * cos(a),
      z + 0.037 * pow(t, 6) * s,
    ]
    const c = j === 0 || j === steps ? trim : color
    return [p, tint(c, 0.77 + 0.18 * cos(9 * t + phase) + 0.18 * cos(v * TAU)), [kind, t, phase]]
  })
}

function head(b) {
  b.tube(
    [
      [0, 1.444, -0.176],
      [0, 1.575, -0.19],
    ],
    0.064,
    skin,
    12,
  )
  tailor(
    b,
    [
      [0, 1.441, -0.154, 0.111, 0.101],
      [0, 1.487, -0.175, 0.092, 0.088],
      [0, 1.511, -0.176, 0.085, 0.079],
      [0, 1.536, -0.186, 0.079, 0.073],
    ],
    (t, a, i) => silk(i === 3 ? yellow : ink, a, t),
    18,
  )
  tailor(
    b,
    [
      [0, 1.531, -0.234, 0.03, 0.046],
      [0, 1.56, -0.217, 0.065, 0.069],
      [0, 1.62, -0.211, 0.092, 0.095],
      [0, 1.66, -0.2, 0.096, 0.097],
      [0, 1.717, -0.201, 0.085, 0.092],
      [0, 1.741, -0.202, 0.06, 0.065],
    ],
    (t, a) => tint(skin, 0.95 + 0.1 * t - 0.2 * cos(a)),
    20,
    12,
  )
  for (let s of [-1, 1]) {
    b.orb([s * 0.091, 1.607, -0.184], [0.014, 0.03, 0.021], skin)
    b.tube(
      [
        [s * 0.022, 1.628, -0.302],
        [s * 0.053, 1.63, -0.293],
        [s * 0.067, 1.634, -0.281],
      ],
      0.0035,
      ink,
    )
    b.tube(
      [
        [s * 0.024, 1.649, -0.301],
        [s * 0.052, 1.65, -0.29],
        [s * 0.074, 1.65, -0.276],
      ],
      0.003,
      ink,
    )
    b.tube(
      [
        [s * 0.101, 1.582, -0.177],
        [s * 0.113, 1.531, -0.146],
      ],
      0.0037,
      gold,
    )
    b.orb([s * 0.113, 1.53, -0.146], [0.008, 0.015, 0.009], 0x66c7b7)
  }
  b.tube(
    [
      [0, 1.642, -0.299],
      [0, 1.607, -0.32],
      [0, 1.6, -0.303],
    ],
    (t) => 0.008 + 0.005 * t,
    skin,
    6,
  )
  b.tube(
    [
      [-0.019, 1.583, -0.302],
      [0, 1.58, -0.305],
      [0.019, 1.583, -0.302],
    ],
    0.0026,
    0x9d5540,
  )
}

function hair(b) {
  // Tight hairline at the brow, layered into the half-up knot and free locks.
  b.surface(
    b.low ? 7 : 12,
    b.low ? 16 : 32,
    (t, v) => {
      const a = v * TAU
      const arc = t * (2 + 0.72 * sin(a) + 0.11 * sin(4 * a + 0.61))
      const c = wash(0x0c1a29, 0x284459, 0.33 + 0.14 * sin(9 * a + 4 * t) + 0.31 * cos(6 * t))
      return [
        [0.112 * sin(arc) * cos(a), 1.657 + 0.136 * cos(arc), -0.185 + 0.132 * sin(arc) * sin(a)],
        c,
        fixed,
      ]
    },
    true,
  )
  function lock(knots, w, phase) {
    b.surface(
      b.low ? 14 : 24,
      b.low ? 5 : 8,
      (t, v, j, k) => {
        const [x, y, z] = curve(knots, t)
        const radius = w * (1 - 0.999 * pow(t, 1.84)) * (1 + 0.26 * sin(4 * t))
        const a = v * TAU
        const sh = sin(a) * radius * 0.68
        const c = wash(
          0x081522,
          0x2c4a61,
          0.21 + 0.16 * cos(a * 3 + phase) + 0.45 * pow(abs(cos(t * 8 + 0.52 * phase)), 16),
        )
        return [
          [x + cos(a) * radius, y + sh * 0.84, z + sh * 0.52],
          k === 2 ? tint(c, 1.6) : c,
          [4, t, phase],
        ]
      },
      true,
    )
  }
  // The entire hair mass is continuous at the crown. Its lower edge splits
  // into groups of locks, each with slightly different length and highlights.
  const stream = [
    [0, 1.717, -0.101, 0.077],
    [0, 1.556, -0.008, 0.111],
    [0.012, 1.433, 0.157, 0.137],
    [0.04, 1.338, 0.397, 0.136],
    [0.068, 1.261, 0.632, 0.148],
    [0.036, 1.204, 0.92, 0.116],
    [-0.037, 1.177, 1.213, 0.073],
  ]
  b.surface(b.low ? 13 : 26, b.low ? 27 : 53, (u, v) => {
    const s = v * 2 - 1
    const f = sin(19 * s)
    const t = u * (1 - pow(u, 3) * (0.109 + 0.189 * s * s + 0.049 * f + 0.024 * sin(37 * s)))
    const [x, y, z, w] = curve(stream, t)
    const ripple = 0.006 * sin(31 * s + 3 * t)
    const thick = 0.051 * (1 - s * s) + ripple
    const point = [x + (s + 0.036 * sin(13 * s)) * w, y + thick * 0.79 + 0.021 * f * u, z + thick * 0.57]
    const glint = 0.62 * pow(abs(cos(9.1 * t + 0.437 * s + 0.21 * sin(s * 5))), 16)
    const c = wash(0x07121d, 0x22445c, 0.22 + 0.17 * sin(41 * s + 2 * t) + glint)
    return [point, c, [4, t, 1 + 0.38 * s]]
  })
  for (let i = -2; i <= 2; i++) {
    const u = i / 2,
      f = sin(9 * u)
    const parts = stream.map(([x, y, z, w], k) => [
      x + u * w,
      y + 0.022 * f * (k / 6),
      z + (0.043 * f * k) / 6,
    ])
    parts[6] = [0.164 * u - 0.036, 1.167 + 0.081 * f, 1.216 - 0.306 * abs(u) + 0.074 * f]
    lock(parts, 0.037 - 0.017 * abs(u), 1 + 0.38 * u)
  }
  for (let s of [-1, 1]) {
    lock(
      [
        [s * 0.017, 1.747, -0.283],
        [s * 0.079, 1.669, -0.261],
        [s * 0.102, 1.572, -0.248],
        [s * 0.146, 1.514, -0.147],
        [s * 0.203, 1.484, 0.04],
        [s * 0.234, 1.368, 0.208],
      ],
      0.017,
      0.7 + s,
    )
    lock(
      [
        [s * 0.094, 1.679, -0.188],
        [s * 0.129, 1.622, -0.09],
        [s * 0.146, 1.552, 0.034],
        [s * 0.203, 1.497, 0.269],
        [s * 0.171, 1.499, 0.522],
        [s * 0.254, 1.496, 0.762],
      ],
      0.009,
      2 + s,
    )
  }
  b.orb([0, 1.797, -0.133], [0.066, 0.083, 0.071], 0x16263a, 14)
  tailor(
    b,
    [
      [0, 1.74, -0.128, 0.083, 0.074],
      [0, 1.786, -0.13, 0.073, 0.078],
      [0, 1.798, -0.131, 0.081, 0.082],
      [0, 1.823, -0.132, 0.069, 0.071],
    ],
    (t, a, i) => silk(i === 1 ? red : gold, a, t),
  )
  for (let s of [-1, 1]) {
    b.tube(
      [
        [0, 1.791, -0.103],
        [s * 0.068, 1.842, -0.115],
        [s * 0.083, 1.876, -0.126],
        [s * 0.084, 1.913, -0.135],
      ],
      (t) => 0.017 * (1 - 0.93 * t),
      gold,
      6,
    )
    b.tube(
      [
        [s * 0.017, 1.789, -0.074],
        [s * 0.066, 1.858, -0.083],
        [s * 0.044, 1.889, -0.105],
      ],
      (t) => 0.009 * (1 - 0.74 * t),
      yellow,
      5,
    )
  }
  b.tube(
    [
      [-0.156, 1.782, -0.111],
      [0.161, 1.815, -0.164],
    ],
    0.006,
    gold,
    7,
  )
  b.orb([-0.149, 1.783, -0.111], [0.014, 0.021, 0.014], 0x5de1cf, 8, 5)
  b.orb([0, 1.808, -0.027], [0.032, 0.047, 0.032], 0x27b9a5)
  for (let sign of [-1, 1]) {
    const edge = [
      [0, 1.756, 0.004],
      [sign * 0.093, 1.753, -0.007],
      [sign * 0.133, 1.783, -0.044],
      [sign * 0.114, 1.826, -0.087],
      [sign * 0.079, 1.821, -0.101],
    ]
    b.tube(
      sample(12, (u) => curve(edge, u)),
      (t) => 0.012 * (1 - 0.76 * t),
      yellow,
      5,
    )
  }
  lock(
    [
      [0.015, 1.756, -0.042],
      [0.031, 1.688, 0.071],
      [0.063, 1.617, 0.219],
      [0.127, 1.551, 0.45],
      [0.237, 1.522, 0.743],
      [0.276, 1.456, 1.061],
    ],
    0.034,
    1.2,
  )
  silkStrip(
    b,
    [
      [0, 1.789, -0.093],
      [-0.1, 1.8, 0.011],
      [-0.194, 1.725, 0.228],
      [-0.291, 1.762, 0.54],
      [-0.376, 1.692, 0.81],
      [-0.451, 1.615, 1.058],
      [-0.676, 1.595, 1.373],
    ],
    0.032,
    0xef4124,
    0xff8651,
    0.5,
  )
  silkStrip(
    b,
    [
      [0, 1.78, -0.082],
      [-0.113, 1.747, 0.013],
      [-0.258, 1.641, 0.22],
      [-0.361, 1.619, 0.401],
      [-0.479, 1.528, 0.711],
      [-0.576, 1.513, 0.967],
    ],
    0.02,
    0xdb2a24,
    0xffaf5f,
    0.74,
  )
}

export function robes(b) {
  b.paint = fixed
  for (const s of [-1, 1]) {
    boots(b, s)
    sleeve(b, s)
    silkStrip(
      b,
      [
        [s * 0.12, 1.016, 0.027],
        [s * 0.229, 1.002, 0.193],
        [s * 0.359, 0.901, 0.483],
        [s * 0.457, 0.929, 0.866],
        [s * 0.596, 0.795, 1.154],
        [s * 0.684, 0.773, 1.519],
      ],
      0.047,
      0x237f86,
      yellow,
      s + 0.86,
    )
  }
  skirt(b)
  sash(b)
  head(b)
  hair(b)
  silkStrip(
    b,
    [
      [0.185, 1.398, -0.112],
      [0.313, 1.333, 0.185],
      [0.38, 1.215, 0.47],
      [0.56, 1.32, 0.93],
      [0.811, 1.15, 1.26],
      [0.903, 1.066, 1.606],
    ],
    0.065,
    ivory,
    ice,
    2.2,
  )
  silkStrip(
    b,
    [
      [-0.12, 1.041, 0.029],
      [-0.177, 0.936, 0.269],
      [-0.312, 0.93, 0.624],
      [-0.32, 0.847, 0.96],
      [-0.44, 0.845, 1.193],
      [-0.483, 0.772, 1.481],
    ],
    0.024,
    red,
    0xfa7643,
    0.89,
  )
}
