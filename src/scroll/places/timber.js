import { mix } from '../../art/palette.js'
import { lerp, sample } from './ink.js'
import { roof, finial } from './roof.js'

function column(b, x, top, base, d, back = false) {
  const { c, bar, wash, oval, line } = b
  if (d * b.density < 1.08) {
    bar(x - d, top, 2 * d, base - top, back ? c.lacquer : c.red)
    line(
      [
        [x - d * 0.41, top],
        [x - d * 0.41, base],
      ],
      c.rose,
      0.34,
      0.61,
    )
    bar(x - d * 1.3, base - 1, d * 2.6, 0.68, c.gold)
    return
  }
  const color = back
    ? c.lacquer
    : wash(x - d, top, x + d, top, c.lacquer, c.red, c.vermilion, c.lacquer, c.shadow)
  bar(x - d, top, 2 * d, base - top, color)
  if (!back)
    line(
      [
        [x - d * 0.44, top + 2 * d],
        [x - d * 0.47, base - 2 * d],
      ],
      c.rose,
      0.29,
      0.72,
    )
  for (const h of [top + 1.61 * d, base - 1.67 * d]) {
    bar(x - 1.12 * d, h - 0.35 * d, d * 2.24, 0.8 * d, c.wood)
    bar(x - 1.14 * d, h, d * 2.28, 0.29 * d, c.gold)
  }
  bar(x - d * 1.31, base - d, 2.62 * d, d, c.ink)
  oval(x, base - d, d * 1.26, d * 0.31, back ? c.stone : c.gold)
  bar(x - d * 1.55, base - 0.38 * d, 3.1 * d, 0.52 * d, c.stone)
}

// Short beams interlock in pairs, growing wider from the column to the roof.
function bracket(b, x, y, s) {
  const { c, local, shape, bar, oval, line } = b
  if (s * b.density < 1.02) {
    shape(
      [
        [x - 7 * s, y],
        [x + 7 * s, y],
        [x + 1.5 * s, y + 5.97 * s],
        [x - 1.5 * s, y + 5.97 * s],
      ],
      c.wood,
    )
    line(
      [
        [x - 5 * s, y + s],
        [x - 2 * s, y + 2.56 * s],
        [x + 2 * s, y + 2.56 * s],
        [x + 5 * s, y + s],
      ],
      c.gold,
      0.76,
    )
    bar(x - 2.9 * s, y + 3.14 * s, 5.8 * s, 1.38 * s, c.vermilion)
    oval(x, y + 4.81 * s, 0.81 * s, 0.95 * s, c.gilt)
    return
  }
  local(x, y, s, () => {
    for (let j = 2; j >= 0; j--) {
      const w = 7.4 - 2.12 * j,
        v = j * 2.17
      shape(
        [
          [-w, v - 1.35],
          [-w * 0.64, v - 0.23],
          [w * 0.64, v - 0.23],
          [w, v - 1.35],
          [w - 0.21, v + 1.25],
          [w * 0.31, v + 1.84],
          [-w * 0.31, v + 1.84],
          [-w + 0.21, v + 1.25],
        ],
        j === 1 ? c.red : c.slate,
      )
      line(
        [
          [-w + 0.29, v + 0.32],
          [-w * 0.57, v + 1.09],
          [w * 0.57, v + 1.09],
          [w - 0.25, v + 0.28],
        ],
        j === 1 ? c.rose : c.gold,
        0.63,
      )
      bar(-1.35, v - 1.45, 2.7, 2.71, c.lacquer)
      bar(-1.28, v - 1.35, 2.57, 0.55, c.gilt)
      oval(0, v, 0.59, 0.61, c.gold)
    }
  })
}

export function windowBay(b, x, y, w, h, on, lattice = true) {
  const { c, lit, dark, wash, bar, line, r } = b
  const warm = lit && on
  const paper = warm
    ? b.inkWash
      ? mix('#e8e4d9', '#f3cf95', dark)
      : mix(c.ivory, '#ffb94d', 0.19 + 0.81 * dark)
    : mix(c.cloud, c.slate, 0.68 + dark * 0.17)
  const cols = Math.max(2, Math.round(w / 3.47))
  if (w * b.density < 7.22 || h * b.density < 8.4) {
    bar(x, y, w, h, c.shadow)
    bar(x + 0.55, y + 0.58, w - 1.1, h - 1.16, paper)
    bar(x, y + h * 0.32, w, 0.47, c.wood)
    for (let i = 1; i < cols; i++) bar(x + (w * i) / cols + r(-0.13, 0.13), y, 0.47, h, c.wood)
    return
  }
  const pane = warm
    ? wash(x, y, x, y + h, mix(c.gold, paper, 0.52), paper, mix(c.lemon, paper, 0.32), c.gold)
    : wash(x, y, x, y + h, c.ink, paper, mix(paper, c.ink, 0.43))
  bar(x, y, w, h, c.shadow)
  const margin = Math.max(0.45, Math.min(w * 0.12, 1.32))
  bar(x + margin, y + margin, w - 2 * margin, h - 2 * margin, pane)
  for (let i = 1; i < cols; i++) {
    const u = x + (w * i) / cols
    line(
      [
        [u, y + 0.09],
        [u + r(-0.13, 0.13), y + h],
      ],
      c.wood,
      Math.min(0.85, 0.39 + w * 0.013),
      0.89,
    )
  }
  for (let t of [0.29, 0.69]) bar(x, y + t * h, w, 0.68, c.wood, 0.89)
  if (!b.inkWash && lattice && w > 5 && b.density * w > 8.1) {
    for (let j = 0; j < cols; j++) {
      const mid = x + ((j + 0.5) * w) / cols
      const a = Math.min(1.36, (w * 0.43) / cols)
      line(
        [
          [mid - a, y + h * 0.22],
          [mid, y + h * 0.13],
          [mid + a, y + h * 0.223],
        ],
        c.lacquer,
        0.45,
        0.76,
      )
      if (j % 2 === 0)
        line(
          [
            [mid - a, y + h * 0.82],
            [mid, y + h * 0.73],
            [mid + a, y + h * 0.82],
          ],
          c.wood,
          0.39,
          0.73,
        )
    }
  }
  if (w > 9) bar(x - 0.24, y + h, w + 0.48, 0.73, c.gold, 0.68)
}

export function rail(b, x0, x1, y0, y1, h, n, stone = false) {
  const { c, line, bar, oval, shape, snow } = b
  const paint = stone ? c.stone : c.lacquer,
    face = stone ? c.cloud : c.red,
    edge = stone ? c.ivory : c.gold
  const a = x0,
    d = x1,
    u = y0,
    v = y1,
    th = Math.max(0.75, h * 0.13)
  shape(
    [
      [a, u - h * 0.02],
      [d, v - h * 0.02],
      [d, v + th * 1.75],
      [a, u + th * 1.75],
    ],
    paint,
  )
  for (const y of [h * 0.83, h * 0.39, 0]) {
    line(
      [
        [a, u - y],
        [d, v - y],
      ],
      paint,
      th * 1.26,
    )
    line(
      [
        [a, u - y - th * 0.37],
        [d, v - y - th * 0.37],
      ],
      y === 0 ? face : snow ? c.snow : edge,
      th * 0.55,
    )
  }
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = lerp(a, d, t),
      y = lerp(u, v, t)
    const r = (i === 0 || i === n ? 1.45 : 1) * th
    bar(x - r * 0.56, y - h, r * 1.12, h, paint)
    bar(x - r * 0.51, y - h, r * 0.54, h, face)
    oval(x, y - h, r * 0.69, r * 0.63, snow ? c.snow : edge)
  }
}

function truss(b, x, y, w, h) {
  const { c, line, shape, bar, oval, wash } = b
  bar(x, y, w, h, wash(x, y, x, y + h, c.shadow, c.tile, c.turquoise, c.tile, c.ink))
  bar(x - 0.6, y - 0.41, w + 1.2, 0.81, c.gold)
  bar(x - 0.38, y + h - 0.55, w + 0.76, 1.2, c.lacquer)
  bar(x, y + h - 0.51, w, 0.41, c.gilt)
  if (b.inkWash) {
    b.hairline(x, y + h * 0.52, x + w, y + h * 0.45, c.celadon, 0.53, 0.36)
    return
  }
  if (h * b.density < 3.24) return
  const count = Math.max(1, Math.floor(w / 19))
  for (let k = 0; k < count; k++) {
    const u = x + ((k + 0.5) * w) / count,
      a = (w / count) * 0.5
    const mid = y + h * 0.5,
      r = h * 0.31
    shape(
      [
        [u - r, mid],
        [u, mid - r],
        [u + r, mid],
        [u, mid + r],
      ],
      c.gold,
    )
    oval(u, mid, r * 0.34, r * 0.34, c.red)
    for (const s of [-1, 1]) {
      line(
        [
          [u + s * r * 1.42, mid],
          [u + s * a * 0.49, mid - r * 0.53],
          [u + s * a * 0.83, mid - r * 0.53],
          [u + s * a * 0.83, mid + r * 0.44],
          [u + s * a * 0.59, mid + r * 0.48],
        ],
        c.celadon,
        0.57,
      )
    }
  }
}

// Tiny, hand-lettered 山河 tablet, legible even without installed CJK fonts.
function plaque(b, x, y, w, h) {
  const { c, shape, line, bar, oval, local } = b
  bar(x - w / 2 - 0.63, y - h / 2 - 0.58, w + 1.26, h + 1.16, c.shadow)
  bar(x - w / 2, y - h / 2, w, h, c.gold)
  bar(x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, c.tile)
  local(x, y, h / 15.6, () => {
    const mark = (pts) => shape(pts, c.gilt)
    mark([
      [-7.69, -5.05],
      [-5.56, -4.44],
      [-6.24, 3.5],
      [-7.26, 3.74],
    ])
    mark([
      [-11.44, -2.15],
      [-9.94, -1.51],
      [-10.41, 3.18],
      [-3.31, 2.78],
      [-3.11, -2.88],
      [-1.46, -2.13],
      [-2.22, 4.47],
      [-3.5, 3.85],
      [-10.74, 4.51],
      [-11.6, 4.12],
    ])
    mark([
      [1, -4.08],
      [3.42, -3.32],
      [3.37, -1.99],
      [1.54, -2.86],
    ])
    mark([
      [0.54, -1.05],
      [2.71, -0.66],
      [2.52, 0.63],
      [1.54, 0.12],
    ])
    mark([
      [0.63, 2.91],
      [3.02, 1.3],
      [1.84, 4.6],
      [0.96, 4.21],
    ])
    mark([
      [3.54, -3.97],
      [11.38, -4.72],
      [12.28, -3.64],
      [9.87, -3.52],
      [9.68, 4.21],
      [8.47, 5.2],
      [6.65, 3.68],
      [8.26, 3.49],
      [8.54, -3.41],
      [4.46, -2.97],
    ])
    line(
      [
        [4.32, -1.3],
        [7.03, -1.57],
        [6.85, 1.39],
        [4.52, 1.56],
        [4.32, -1.3],
      ],
      c.gilt,
      0.95,
    )
  })
  for (const s of [-1, 1]) {
    shape(
      [
        [x + s * 0.45 * w, y],
        [x + s * 0.53 * w, y - h * 0.32],
        [x + s * 0.57 * w, y],
        [x + s * 0.53 * w, y + h * 0.32],
      ],
      c.gold,
    )
    oval(x + s * 0.428 * w, y, 0.74, 0.7, c.gilt)
  }
}

// A carved cloud brace meets the column at the foot and the painted beam
// at the top. Grain and gilding are applied before the hanging lanterns.
function scrollBrace(b, x, y, size, side) {
  const { ctx, c, local, stroke, fill, line, oval } = b
  local(
    x,
    y,
    size,
    () => {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(20, 0)
      ctx.bezierCurveTo(16, 1.4, 18, 4.1, 13.2, 4.05)
      ctx.quadraticCurveTo(10.66, 7.49, 7.3, 6.22)
      ctx.bezierCurveTo(4.03, 7.51, 7.77, 11.41, 3.21, 11.31)
      ctx.lineTo(0.85, 16.74)
      ctx.lineTo(0, 16.74)
      fill(c.lacquer)
      stroke(c.gold, 0.61)
      line(
        [
          [1.41, 11.58],
          [1.4, 1.7],
          [14.93, 1.68],
        ],
        c.vermilion,
        1.1,
      )
      ctx.beginPath()
      ctx.moveTo(11.48, 3.64)
      ctx.bezierCurveTo(2.38, 2.1, 2.64, 11.6, 5.48, 7.31)
      stroke(c.gilt, 0.74)
      oval(4.41, 4.43, 1.32, 1.26, c.turquoise)
    },
    side,
  )
}

function dais(b, x, y, w, h, steps = true) {
  const { c, bar, shape, line, patina, wash, snow } = b
  const u = y - h
  shape(
    [
      [x - w, y],
      [x - w * 0.944, u],
      [x + w * 0.929, u],
      [x + w, y],
    ],
    wash(x, u, x, y, c.ink, c.stone, c.ink),
  )
  for (let i = 0; i < 3; i++) {
    const v = u + (h * (i + 0.35)) / 3
    line(
      [
        [x - w * 0.934, v],
        [x + w * 0.937, v + 0.14],
      ],
      c.ink,
      0.45,
      0.78,
    )
    for (let j = -6; j <= 6; j++) {
      const q = x + (j + (i % 2 ? 0.22 : -0.22)) * w * 0.142
      line(
        [
          [q, v],
          [q - 0.14, v + h * 0.24],
        ],
        c.ink,
        0.44,
        0.76,
      )
    }
  }
  patina(x - w * 0.93, u, w * 1.86, h, w * 0.58)
  bar(x - w * 0.97, u, w * 1.94, h * 0.18, c.cloud)
  bar(x - w * 0.97, u - 0.38, w * 1.94, 0.83, snow ? c.snow : c.ivory)
  bar(x - w, y - 1.36, w * 2, 1.36, c.shadow)
  if (!steps) return
  const n = Math.ceil(h / 1.92)
  for (let j = 0; j < n; j++) {
    const t = j / n
    const z = lerp(u, y, t),
      r = w * (0.152 + 0.105 * t)
    bar(x - r, z, r * 2, h / n + 0.08, c.stone)
    bar(x - r, z, r * 2, (h / n) * 0.49, snow ? c.snow : c.cloud)
  }
  for (const s of [-1, 1]) rail(b, x + s * 0.17 * w, x + s * 0.254 * w, u, y, h * 0.49, 4, true)
}

export function pagoda(b) {
  const { c, rng, dark, lit, bar, line, shape, oval, wash, light, lantern } = b
  dais(b, 0, 0, 56, 12)
  const levels = [-49, -90, -128, -164, -198, -230, -260]
  for (let i = 0; i < 7; i++) {
    const w = [75, 69.3, 63.8, 58.2, 52.9, 47.7, 42.2][i],
      r = w * 0.56
    const y = levels[i],
      base = i === 0 ? -12 : levels[i - 1] - 11.48 + i * 0.34
    const h = base - y,
      darkWood = mix(c.wood, c.shadow, 0.51)
    const facets = [-1, -0.469, 0.343, 1]
    const dy = (q) => -Math.max(0, -0.469 - q, q - 0.343) * 4 + 0.64 * q
    const upper = y + 1.06
    const laterals = [c.bronze, c.red, c.lacquer]
    const floorGlow = (i === 0 || i === 6 || rng() > 0.18) && lit
    for (let j = 0; j < 3; j++) {
      const a = facets[j],
        d = facets[j + 1],
        u = r * a,
        v = r * d
      const ya = base + dy(a),
        yb = base + dy(d)
      const panel = wash(u, upper, u, base, c.shadow, laterals[j], darkWood)
      shape(
        [
          [u, upper - 2],
          [v, upper - 2],
          [v, yb],
          [u, ya],
        ],
        panel,
      )
      const n = j === 1 ? 3 : 2
      for (let k = 0; k < n; k++) {
        const x = lerp(u, v, (k + 0.5) / n),
          span = ((v - u) / n) * 0.79
        windowBay(
          b,
          x - span / 2,
          y + h * 0.224,
          span,
          h * 0.603,
          floorGlow && (j !== 2 || k === 0 || i === 0),
          true,
        )
      }
      truss(b, u, y + h * 0.11, v - u, h * 0.11)
      if (j !== 1) {
        shape(
          [
            [u, upper],
            [v, upper - 2],
            [v, yb],
            [u, ya],
          ],
          j === 2 ? c.shadow : c.bronze,
          j === 2 ? 0.31 : 0.12,
        )
      }
      for (let k = 0; k <= n; k++) {
        const q = lerp(u, v, k / n)
        if (k > 0 || j === 0) column(b, q, y + 1.8, base + dy(q / r), w * 0.017)
        bracket(b, q, y + 1.66, w * 0.0103)
      }
      if (floorGlow)
        light((u + v) * 0.5, y + h * 0.58, (v - u) * 0.82, h * 0.72, dark * (j === 2 ? 0.29 : 0.41))
      if (j !== 1 || i !== 0) rail(b, u * 1.145, v * 1.145, ya, yb, h * 0.21, 4)
      else {
        for (const s of [-1, 1]) {
          const q = s * 13
          lantern(q, y + 7, 3.17, 3.08)
          rail(b, q, s * r * 0.49, base, base - 0.3, h * 0.2, 2)
        }
      }
    }
    const floor = sample(18, (t) => [(t * 2 - 1) * r * 1.18, base + dy(t * 2 - 1)])
    line(floor, c.shadow, 2.27)
    line(
      floor.map(([x, y]) => [x, y - 0.95]),
      c.gold,
      0.83,
    )
    for (const s of [-1, 1]) {
      if (i % 2 === 0) lantern(s * w * 0.72, y + 2.31, w * 0.039, w * 0.039)
      else {
        line(
          [
            [s * r, y + 8],
            [s * w * 0.782, y + 1],
          ],
          c.lacquer,
          w * 0.021,
        )
        oval(s * w * 0.68, y + 3, w * 0.017, w * 0.017, c.gilt)
      }
    }
    roof(b, 0, y, w, i === 6 ? 34.3 : 24.3 - i * 0.91, {
      ridge: 0.01,
      corner: 0.42,
      bells: true,
      hip: true,
    })
  }
  finial(b, 0, -294, 30.4, true)
}

export function hall(b) {
  const { c, line, bar, shape, light, lantern, lit, dark, wash } = b
  dais(b, 0, 0, 114, 14.1)
  bar(-89, -64, 178, 49.6, wash(0, -64, 0, -14, c.shadow, c.lacquer, c.wood, c.shadow))
  const grid = [-88, -63, -38, -14.5, 14.5, 38, 63, 88]
  for (let i = 0; i < grid.length - 1; i++) {
    const a = grid[i],
      w = grid[i + 1] - a
    if (i === 3) {
      bar(a, -51, w, 37, c.shadow)
      for (const s of [-1, 1]) {
        const xx = s * 8
        bar(xx - 5.6, -49, 11.2, 34, c.red)
        bar(xx - 4.51, -48, 9.02, 20, c.wood)
        windowBay(b, xx - 4.04, -47, 8.08, 18, true)
        for (let n = 0; n < 3; n++)
          for (let j = 0; j < 3; j++) b.oval(xx + (n - 1) * 2.75, -25 + j * 3, 0.66, 0.64, c.gold)
      }
    } else {
      windowBay(b, a + 2.66, -50, w - 5.32, 26.4, i % 3 !== 0 || dark > 0.5)
      bar(a + 2.7, -23, w - 5.4, 6.9, c.red)
      bar(a + 3.51, -22.22, w - 7.02, 5.1, c.lacquer)
    }
  }
  truss(b, -91, -59.7, 182, 8.74)
  for (const x of grid) {
    column(b, x, -59, -14, 2.04)
    bracket(b, x, -59, 1.14)
    if (Math.abs(x) === 38 || Math.abs(x) === 88) lantern(x + Math.sign(x) * 8, -53, 4.5, 5.5)
  }
  for (const s of [-1, 1]) {
    rail(b, s * 21, s * 101, -14.31, -15.14, 9.9, 10, true)
    scrollBrace(b, s * 88, -54, 1.03, s)
  }
  if (lit) light(0, -36, 111, 25, dark * 0.27)
  roof(b, 0, -60.4, 126, 36.9, { ridge: 0.58, corner: 0.36, bells: true, beasts: true })
  bar(-71, -101.6, 142, 27, wash(0, -101, 0, -74, c.ink, c.red, c.lacquer))
  for (let i = -4; i < 4; i++) windowBay(b, i * 17.5 + 2, -99, 13.5, 20, i !== -2)
  truss(b, -72, -101, 144, 6.4)
  for (let i = -4; i <= 4; i++) {
    column(b, i * 17.5, -103, -74.7, 1.11)
    bracket(b, i * 17.5, -101.8, 1.05)
  }
  rail(b, -75, 75, -74.56, -74.56, 5.27, 17)
  plaque(b, 0, -88, 34.5, 13.8)
  roof(b, 0, -102.6, 101, 34.1, { ridge: 0.58, corner: 0.39, bells: true, beasts: true })
  finial(b, 0, -136.52, 11)
}

export function pavilion(b) {
  const { c, line, bar, shape, light, lantern, dark } = b
  dais(b, 0, 0, 53, 7.4, false)
  rail(b, -34, 32, -10, -10, 8.69, 7)
  column(b, -29, -54, -10, 1.92, true)
  column(b, 26, -54, -10, 1.81, true)
  for (const s of [-1, 1]) {
    scrollBrace(b, s * 41, -50, 1.09, -s)
    column(b, s * 40, -56, -7.8, 2.26)
    bracket(b, s * 40, -54.25, 0.96)
    lantern(s * 29, -47.58, 4.24, 4.16)
    rail(b, s * 13, s * 47, -7.4, -7.4, 8.54, 4)
    bar(Math.min(13 * s, 41 * s), -15.38, 28, 1.91, c.red)
  }
  truss(b, -43, -54, 86, 6.4)
  light(0, -34, 52, 35, dark * 0.23)
  roof(b, 0, -54.5, 63.5, 41.8, { ridge: 0, corner: 0.27, bells: true, hip: true })
  finial(b, 0, -95.5, 12.4)
}

export function gate(b) {
  const { c, shape, line, bar, lantern } = b
  shape(
    [
      [-97, 0],
      [-94, -3.2],
      [94, -3.2],
      [97, 0],
    ],
    c.slate,
  )
  bar(-95, -3.52, 190, 1.27, b.snow ? c.snow : c.cloud)
  bar(-35, -1.97, 70, 0.72, c.ivory)
  for (const s of [-1, 1]) {
    const x = 42.5 * s
    for (const u of [x, 88 * s]) {
      const w = Math.abs(u) < 50 ? 4.16 : 3.15
      const high = Math.abs(u) < 50 ? -114 : -80
      bar(u - w * 1.77, -9.5, w * 3.54, 6.48, c.stone)
      bar(u - w * 1.29, -8.55, w * 2.56, 4.83, c.ink)
      bar(u - w, -7.94, w * 2, 3.72, c.stone)
      bar(u - w * 1.81, -9.81, w * 3.62, 1.55, c.cloud)
      column(b, u, high, -8, w)
      bracket(b, u, high + 2, 1.12)
      for (const q of [-1, 1]) {
        bar(u - w * 1.69, -14 + q * 1.82, w * 3.38, 1.12, c.gold)
        bar(u - w * 1.3, high + 23 + q * 3.1, w * 2.6, 1.55, c.gold)
      }
    }
    const a = s > 0 ? 45 : -88
    truss(b, a, -74, 43, 11.14)
    for (const u of [52, 66, 77, 87]) bracket(b, u * s, -77.5, 0.91)
    roof(b, 66.5 * s, -78.2, 42.93, 22.61, { ridge: 0.51, bells: true })
    lantern(65 * s, -62.23, 4.6, 4.78)
    scrollBrace(b, s * 39.75, -91.6, 1.09, -s)
    scrollBrace(b, s * 83.8, -63.8, 0.73, -s)
    scrollBrace(b, s * 46, -63.8, 0.73, s)
  }
  truss(b, -48, -108, 96, 15.3)
  for (let i = -3; i <= 3; i++) bracket(b, i * 14.14, -111.01, 1.21)
  bar(-50, -93.1, 100, 2.75, c.lacquer)
  plaque(b, 0, -99.36, 32, 14.4)
  for (const x of [-30, 30]) lantern(x, -90, 4.43, 5)
  roof(b, 0, -112, 70, 30.2, { ridge: 0.56, corner: 0.36, bells: true, beasts: true })
  finial(b, 0, -142, 9.1)
}
