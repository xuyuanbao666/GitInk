import { mix } from '../../art/palette.js'
import { sample, lerp, tau } from './ink.js'
import { roof } from './roof.js'
import { rail, windowBay } from './timber.js'

function house(b, x, base, w, h, storeys, side, fancy = false, stepped = true) {
  const { c, dark, snow, rng, r, local, wash, shape, line, bar, oval, light, patina, lantern } = b
  local(
    x,
    base,
    1,
    () => {
      const a = -w * 0.47,
        d = w * 0.192,
        e = w * 0.49,
        front = d - a
      const t = w * (fancy ? 0.21 : 0.19),
        rise = -h - t * 0.97
      const shade = wash(a, -h, a, -0.3, c.stone, c.ivory, c.plaster, mix(c.ivory, c.stone, 0.28))
      bar(a, -h, front, h, shade)
      shape(
        [
          [d, -h],
          [d, 0],
          [e, -3.42],
          [e, -h - 3.42],
        ],
        wash(d, -h, e, -2, c.cloud, c.stone, c.cloud),
      )
      bar(a, -1.9, front, 2, c.stone)
      line(
        [
          [d, -1.6],
          [e, -4.26],
        ],
        c.ink,
        1.25,
      )
      patina(a + 0.61, -h + 1, front - 1.72, h - 1.49, Math.ceil(w * 0.85))
      const stories = storeys,
        each = h / stories
      const lit = rng() > 0.32
      for (let j = 0; j < stories; j++) {
        const top = -h + each * j,
          q = each
        if (fancy || (j === 0 && stories > 1)) {
          const n = fancy ? 5 : 3
          const step = front / n
          bar(a, top + 1, front, q - 3.4, c.wood)
          for (let k = 0; k < n; k++) {
            windowBay(
              b,
              a + k * step + 1.16,
              top + 3.41,
              step - 2.3,
              q * 0.58,
              (lit || k === 1) && rng() > 0.24,
            )
            bar(a + k * step, top + 1, 0.91, q - 2.6, c.ink)
          }
          bar(a - 0.68, top + q - 3.27, front + 2.1, 2.09, c.ink)
          if (stories > 1 && j === 0) {
            rail(b, a - 0.54, d + 0.43, top + q - 3.18, top + q - 3.18, 4.39, n * 2)
            const y = top + q + 0.51
            shape(
              [
                [a, y - 3],
                [d, y - 3],
                [d + 3, y],
                [a - 4, y],
              ],
              c.tile,
            )
            line(
              [
                [a - 4, y],
                [d + 3, y],
              ],
              snow ? c.snow : c.ink,
              0.92,
            )
          }
        } else {
          const spot = a + front * 0.26
          bar(spot - front * 0.134, -q * 0.81, front * 0.268, q * 0.75, c.shadow)
          bar(
            spot - front * 0.12,
            -q * 0.739,
            front * 0.24,
            q * 0.69,
            wash(spot, -q * 0.76, spot, -1.8, c.ink, c.wood, c.lacquer),
          )
          line(
            [
              [spot, -q * 0.708],
              [spot, -1.48],
            ],
            c.ink,
            0.9,
          )
          for (const s of [-1, 1]) {
            oval(spot + s * front * 0.037, -q * 0.382, 0.54, 0.51, c.gold)
            line(
              [
                [spot + s * front * 0.081, -q * 0.627],
                [spot + s * front * 0.081, -q * 0.12],
              ],
              c.bronze,
              0.41,
            )
          }
          roof(b, spot, -q * 0.692, front * 0.213, q * 0.187, { plain: true, ridge: 0.45, corner: 0.23 })
          const count = front > 50 ? 3 : 2
          for (let k = 0; k < count; k++) {
            const span = (front * 0.41) / count
            windowBay(
              b,
              a + 0.478 * front + k * span,
              -q * 0.65,
              0.89 * span,
              q * 0.43,
              k % 2 === 0 || lit,
            )
          }
        }
      }
      roof(b, (a + d) * 0.5, -h, front * 0.607, t, {
        plain: true,
        corner: fancy ? 0.17 : 0.102,
        ridge: 0.79,
      })
      const q = (e - d) / 6
      // Stepped horse-head gables, viewed end-on on alternating houses.
      const tips = stepped
        ? [
            [d, -h + 1.4],
            [d + q * 1.1, -h - 0.53],
            [d + q * 1.1, rise + t * 0.44],
            [d + 2.13 * q, rise + t * 0.37],
            [d + q * 2.13, rise - 1.42],
            [d + 3.86 * q, rise - 2.52],
            [d + 3.86 * q, rise + t * 0.27],
            [d + 4.94 * q, rise + t * 0.22],
            [d + 4.94 * q, rise + t * 0.58],
            [e, rise + t * 0.5],
          ]
        : [
            [d, -h + 0.5],
            [d + q * 3.07, rise - 0.82],
            [e, rise + t * 0.73],
          ]
      const wall = [[d, -1.94], ...tips, [e, -5.22]]
      shape(wall, wash(d, -h, e, -h, mix(c.ivory, c.cloud, 0.33), c.cloud, mix(c.cloud, c.stone, 0.45)))
      b.ctx.save()
      b.path(wall, true)
      b.ctx.clip()
      shape(tips.map(([u, v]) => [u, v + 2.29]).concat([...tips].reverse()), c.stone, 0.54)
      patina(d, rise, e - d, -rise, Math.floor(w * 0.93), 0.24)
      for (let j = 0; j < 12; j++) {
        const u = r(d + 1, e - 0.43)
        line(
          [
            [u, rise],
            [u + r(-0.56, 0.38), -h + r(1, 9)],
          ],
          c.ink,
          r(0.24, 0.85),
          r(0.047, 0.15),
        )
      }
      for (let j = 0; j < 3; j++) {
        const yy = -2.2 - 1.28 * j
        line(
          [
            [d, yy],
            [e, yy - 3.53],
          ],
          c.stone,
          0.96,
        )
      }
      b.ctx.restore()
      if (stepped) {
        line(tips, c.ink, 0.59, 0.76)
        for (let k = 0; k < tips.length; k += 2) {
          const [x, y] = tips[k],
            [v, f] = tips[k + 1]
          line(
            [
              [x - 0.99, y - 0.76],
              [x, y],
              [v, f],
              [v + 1.1, f - 0.82],
            ],
            c.ink,
            1.53,
          )
          line(
            [
              [x - 1.12, y - 1.13],
              [v + 1.12, f - 1.06],
            ],
            snow ? c.snow : c.stone,
            0.54,
          )
          line(
            [
              [x, y + 1.53],
              [v, f + 1.53],
            ],
            c.slate,
            0.36,
            0.59,
          )
        }
      } else {
        line(tips, c.ink, 1.91)
        line(
          tips.map(([u, v]) => [u, v - 0.67]),
          snow ? c.snow : c.stone,
          0.72,
        )
      }
      let yy = -h * 0.71 - 3,
        xx = lerp(d, e, 0.54),
        rr = Math.max(2.37, w * 0.05)
      oval(xx, yy, rr * 0.79, rr, c.ink, 0.96, -0.09)
      oval(
        xx,
        yy,
        rr * 0.58,
        rr * 0.81,
        lit && (!b.inkWash || b.lit) ? mix(c.gold, c.lemon, dark) : c.slate,
        0.82,
        -0.09,
      )
      line(
        [
          [xx - rr * 0.63, yy + 0.12],
          [xx + rr * 0.64, yy - 0.58],
        ],
        c.ink,
        0.46,
      )
      line(
        [
          [xx, yy - rr * 0.82],
          [xx + 0.13, yy + rr * 0.82],
        ],
        c.ink,
        0.48,
      )
      line(
        [
          [d, -h + 1.5],
          [d, -2.85],
        ],
        c.stone,
        0.49,
        0.58,
      )
      if (fancy || lit) {
        lantern(a + 3.09, -h + 2.11, fancy ? 3.13 : 2.05, 2.2)
        if (fancy) lantern(d - 3.88, -h + 2.12, 3.13, 2.12)
        light((a + d) * 0.5, -h * 0.58, front * 0.79, h * 0.63, dark * 0.24)
      }
    },
    side,
  )
}

export function village(b) {
  const { ctx, c, shape, line, bar, oval, lantern, snow, patina, rng, r } = b
  ctx.save()
  ctx.scale(rng() > 0.5 ? 1 : -1, 1)
  const tall = rng() > 0.54
  for (const [x, y, w, h, n, side, step] of [
    [-122, -22, 96, 48, 2, 1, true],
    [-62, -22, 72, 31, 1, -1, false],
    [10, -23, 105, 57, 2, 1, false],
    [80, -21, 81, 42, 2, -1, true],
    [125, -11, 66, 30, 1, 1, false],
  ]) {
    house(b, x, y, w, h * r(0.91, 1.04), n, side, false, step)
  }
  // A tall, stepped white garden wall rises behind the nearest roof.
  shape(
    [
      [-41, -46],
      [-41, -76],
      [-28, -76],
      [-28, -85],
      [-14, -85],
      [-14, -93],
      [8, -93],
      [8, -84],
      [19, -84],
      [19, -74],
      [29, -74],
      [29, -40],
    ],
    b.wash(-36, -95, 26, -74, c.plaster, c.cloud),
  )
  for (const [x, y, w] of [
    [-41, -76, 13],
    [-28, -85, 14],
    [-14, -93, 22],
    [8, -84, 11],
    [19, -74, 10],
  ]) {
    line(
      [
        [x - 1.6, y - 0.77],
        [x, y],
        [x + w, y],
        [x + w + 1.6, y - 0.7],
      ],
      c.tile,
      2.71,
    )
    line(
      [
        [x - 1.66, y - 1.58],
        [x + w + 1.7, y - 1.61],
      ],
      snow ? c.snow : c.stone,
      0.91,
    )
    bar(x, y + 0.94, w, 1.03, c.ink, 0.23)
  }
  patina(-29, -84, 47, 22, 66, 0.28)
  for (let i = -1; i <= 1; i++) bar(-4.63 + i * 3.71, -84.5, 2.39, 5.3, c.slate)
  bar(-190, -29, 377, 26, c.ivory)
  bar(-190, -31, 377, 3, c.ink)
  house(b, -159, -4, 71, tall ? 25 : 40, tall ? 1 : 2, -1, false, false)
  house(b, -104, -5, 65, tall ? 37 : 33, 2, 1, true)
  house(b, -47, -5, 53, 21, 1, -1, false, false)
  house(b, 5, -4, 85, 48, 2, -1, true)
  house(b, 92, -5, 72, 26, 1, 1, false, false)
  house(b, 154, -4, 83, r(34, 43), 2, -1)
  for (const x of [47, 52]) bar(x, -28.4, 1.78, 23, c.wood)
  lantern(57, -29.8, 2.12, 2.56)
  bar(-196, -5.71, 392, 5.7, c.ink)
  bar(-196, -5.82, 392, 1.61, snow ? c.snow : c.cloud)
  for (let i = -17; i < 18; i++) bar(i * 11.13 - 5.2, -3.54, 10.51, 2.43, i % 3 ? c.stone : c.slate)
  patina(-194, -4, 387, 3, 133, 0.23)
  for (const x of [-71, 81]) {
    for (let k = 0; k < 4; k++)
      bar(x - 10.2 - k * 0.76, -6.11 + 1.48 * k, 20.4 + 1.52 * k, 1.05, c.cloud)
  }
  for (const x of [-188, -132, -33, 37, 120, 179]) {
    const h = r(6, 12)
    bar(x - 1.11, -h, 2.22, h - 4.39, c.wood)
    bar(x - 0.51, -h, 0.48, h - 4.39, c.gold)
    oval(x, -h, 1.3, 0.67, c.cloud)
  }
  ctx.restore()
}

export function bridge(b) {
  const { ctx, c, line, bar, shape, oval, wash, lantern, snow, dark, light, r, rng } = b
  const top = (x) => -2.5 - 60.7 * Math.pow(Math.max(0, 1 - (x / 215) ** 2), 1.67)
  const arch = (u, y, a, h) =>
    sample(52, (t) => [u - a * Math.cos(t * Math.PI), y - h * Math.sin(t * Math.PI)])
  const arches = [
    [-139, 0, 29, 11.4],
    [0, 0, 92, 46],
    [139, 0, 29, 11.4],
  ]
  const upper = sample(98, (t) => [t * 430 - 215, top(t * 430 - 215)])
  const body = [
    ...upper,
    [215, 0],
    ...arches
      .slice()
      .reverse()
      .flatMap((args) => arch(...args).reverse()),
    [-215, 0],
  ]
  shape(
    body,
    b.inkWash
      ? wash(0, -64, 0, 0, c.ivory, c.cloud, c.stone, c.slate)
      : wash(0, -64, 0, 0, c.cloud, c.stone, mix(c.slate, c.stone, 0.46), c.ink),
  )
  ctx.save()
  b.path(body, true)
  ctx.clip()
  for (let j = 0; j < 13; j++) {
    const y = -j * 4.96
    const length = 215 * Math.sqrt(1 - (Math.max(0, -y - 2.51) / 60.7) ** (1 / 1.67))
    for (let x = -length - 9 + (j % 2) * 7; x < length;) {
      const w = r(9, 19)
      if (y > -44 && Math.abs(x + w * 0.5) < 92 * Math.sqrt(1 - ((y - 5) / 46) ** 2) - w * 0.53) {
        x += w
        continue
      }
      if (b.inkWash) {
        const tone = rng() > 0.54 ? c.ink : c.ivory
        const start = x + w * r(0.04, 0.33)
        const end = x + w * r(0.6, 1.1)
        shape(
          [
            [start, y - 4.71],
            [end, y - 4.15],
            [x + w, y - 1],
            [start + 1, y - 2],
          ],
          tone,
          r(0.04, 0.19),
        )
        if (rng() > 0.31) b.hairline(start, y - 4.82, end, y - 4.69, c.ink, r(0.29, 0.84), r(0.21, 0.74))
        if (rng() > 0.65) b.hairline(x, y - 4.86, x + 0.1, y - 1, c.ink, 0.54, 0.69)
        x += w
        continue
      }
      bar(x, y - 4.85, w - 0.3, 4.32, rng() > 0.54 ? c.ink : c.cloud, r(0.09, 0.24))
      line(
        [
          [x, y],
          [x, y - 4.9],
          [x + w, y - 4.93],
        ],
        c.ink,
        0.5,
        0.75,
      )
      if (b.density > 1.34) b.hairline(x, y - 4.5, x + w, y - 4.39, c.ivory, 0.42, 0.4)
      else bar(x, y - 4.52, w - 0.31, 0.46, c.ivory, 0.38)
      x += w
    }
  }
  b.patina(-215, -62, 430, 62, 285, 0.26)
  ctx.restore()
  for (const [u, y, a, h] of arches) {
    const border = a === 92 ? 6.04 : 3.43
    const count = a === 92 ? 31 : 13
    const pt = (t, q) => [
      u - (a + border * q) * Math.cos(Math.PI * t),
      y - (h + border * q) * Math.sin(Math.PI * t),
    ]
    for (let i = 0; i < count; i++) {
      const shade = i === count >> 1 ? c.gold : mix(c.stone, c.cloud, r(0.13, 0.78))
      const lo = i / count,
        hi = (i + 1) / count
      const block = [
        pt(lo, 0),
        pt(lo, 1),
        pt((lo + hi) / 2, 1),
        pt(hi, 1),
        pt(hi, 0),
        pt((lo + hi) / 2, 0),
      ]
      shape(block, shade)
      line(block, c.ink, 0.67, 0.79)
    }
    line(arch(u, y, a, h), c.shadow, 1.91)
    line(arch(u, y, a + 1, h + 1.46), c.ivory, 0.84, 0.93)
    line(arch(u, y, a + border, h + border), c.gilt, 0.52, 0.65)
    for (const s of [-1, 1]) {
      const x = u + s * (a + border * 0.57)
      bar(x - border * 0.74, -5.2, border * 1.48, 4.92, c.ink)
      bar(x - border * 0.75, -5.23, border * 1.5, 1.03, c.cloud)
    }
  }
  line(upper, c.ink, 3.15)
  line(
    upper.map(([x, y]) => [x, y - 0.77]),
    snow ? c.snow : c.ivory,
    1.47,
  )
  line(
    upper.map(([x, y]) => [x, y - 1.73]),
    c.stone,
    0.94,
  )
  for (const s of [-1, 1]) {
    const y = top(s * 113)
    oval(s * 113, y + 9, 4.6, 4.6, c.ink)
    oval(s * 113, y + 9, 3.43, 3.43, c.gold)
    oval(s * 113, y + 9, 2.41, 2.4, c.tile)
  }
  const n = 32
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * 427,
      y = top(x),
      h = i % 4 === 0 ? 13.81 : 11.49,
      w = i % 4 === 0 ? 1.75 : 1.05
    if (i < n) {
      const u = ((i + 1) / n - 0.5) * 427,
        v = top(u)
      for (const rise of [4.71, 10.12]) {
        line(
          [
            [x, y - rise],
            [u, v - rise],
          ],
          c.ink,
          1.91,
        )
        line(
          [
            [x, y - rise - 0.54],
            [u, v - rise - 0.54],
          ],
          snow ? c.snow : c.cloud,
          0.97,
        )
      }
      for (let k = 1; k <= 2; k++) {
        const f = k / 3,
          px = lerp(x, u, f),
          py = lerp(y, v, f)
        bar(px - 0.46, py - 9.52, 0.91, 4.5, c.stone)
      }
    }
    bar(x - w, y - h, w * 2, h, c.slate)
    bar(x - w + 0.36, y - h, w * 0.78, h, c.cloud)
    bar(x - w * 1.29, y - 2.4, w * 2.58, 1.79, c.stone)
    oval(x, y - h - 0.24, w * 1.1, w * 1.2, c.stone)
    oval(x - 0.4, y - h - 0.69, w * 0.72, w * 0.73, snow ? c.snow : c.ivory)
    if (i % (b.inkWash ? 8 : 4) === (b.inkWash ? 4 : 2)) lantern(x, y - 10.6, 2.37, 2.27)
  }
  oval(0, -57, 5.36, 5.4, c.ink)
  oval(0, -57, 4.56, 4.49, c.gold)
  oval(0, -57, 3.78, 3.84, c.slate)
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8
    oval(2.12 * Math.cos(a), -57 + 2.12 * Math.sin(a), 1.29, 0.46, c.gilt, 0.93, a)
  }
  oval(0, -57, 0.91, 0.93, c.rose)
  for (const s of [-1, 1]) {
    const x = s * 181,
      y = top(x)
    bar(x - 1.03, y - 30.85, 2.06, 30.85, c.wood)
    line(
      [
        [x - 5.45, y - 27.81],
        [x + 5.45, y - 27.81],
      ],
      c.ink,
      1.05,
    )
    oval(x, y - 31.43, 1.81, 1.84, c.gold)
    lantern(x - s * 4.9, y - 27.5, 3.84, 1.93)
    light(x, y - 18, 18, 18, dark * 0.35)
  }
}

export function rope(b) {
  const { c, snow, bar, shape, line, oval, lantern, r } = b
  const curve = (t) => 41 * (1 - (2 * t - 1) ** 2)
  const at = (t, offset) => [440 * t - 220, curve(t) + offset]
  const n = 78
  for (const off of [-14.8, -8.4, -3.1, 1.76]) {
    const pts = sample(66, (t) => at(t, off))
    line(pts, c.ink, 1.72)
    line(
      pts.map(([x, y]) => [x, y - 0.4]),
      c.gold,
      0.53,
    )
  }
  for (let k = 0; k < n; k++) {
    const a = k / n,
      d = (k + 0.94) / n
    const shade = r(-0.33, 0.24)
    shape([at(a, -2.21), at(d, -2.21), at(d, 0.78), at(a, 0.78)], c.wood)
    shape(
      [at(a, -2.31 + shade), at(d, -2.33 + shade), at(d, -0.85), at(a, -0.8)],
      snow ? c.snow : c.bronze,
    )
  }
  for (let k = 0; k <= 18; k++) {
    const t = k / 18,
      [x, y] = at(t, 0)
    bar(x - 0.66, y - 16.1, 1.29, 18.56, c.lacquer)
    oval(x, y - 16.37, 0.91, 0.94, c.gold)
    if (k < 18) {
      const mid = t + 1 / 36
      line([[x, y - 14.6], at(mid, -2.79), at(t + 1 / 18, -14.67)], c.wood, 0.62)
    }
    if (b.inkWash ? k % 6 === 3 : k % 2) lantern(x, y - 14.2, 3.38, 2.7)
    if (k > 1 && k < 17 && k % 3 === 1) {
      shape(
        [
          [x - 0.29, y],
          [x + 3.37, y],
          [x + 6.1, y + 6.48],
          [x + 1.46, y + 4.47],
        ],
        c.red,
      )
      line(
        [
          [x + 0.44, y],
          [x + 2.54, y + 4.15],
        ],
        c.gold,
        0.41,
      )
    }
  }
  for (const s of [-1, 1]) {
    bar(s * 217 - 2.13, -25, 4.26, 27.4, c.lacquer)
    bar(s * 217 - 1.73, -25, 1.29, 24.8, c.vermilion)
    oval(s * 217, -25.6, 2.55, 2.3, c.gold)
    line(
      [
        [s * 219, -22],
        [s * 211, -22],
      ],
      c.wood,
      1.34,
    )
    line(
      [
        [s * 217, -21.34],
        [s * 187, -7.14],
      ],
      c.ink,
      0.89,
    )
    lantern(s * 213, -22, 3.53, 1.82)
  }
}
