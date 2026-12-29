import { mix } from '../../art/palette.js'
import { lerp, sample } from './ink.js'

// Project adjoining roof faces into the same eave. A tile follows a curved
// meridian from the ridge to the drip course. The side faces fan out at the hip.
export function roof(b, x, y, w, h, options = {}) {
  const { c, snow, rng, r, local, stroke, shape, oval, line, wash, fill, ctx } = b
  const {
    ridge = 0.55,
    corner = 0.34,
    hip = false,
    plain = false,
    bells = false,
    beasts = false,
  } = options
  const left = hip ? -0.51 : -0.72,
    right = hip ? 0.34 : 0.66
  const high = plain ? c.slate : c.turquoise
  const copper = plain ? c.stone : c.gold
  const edge = plain ? c.cloud : c.gilt
  const crown = (t) => -h * (1 + 0.04 * t * t - 0.014 * t)
  const hipT = (u) => Math.min(1, Math.max(-1, (2 * (u - left)) / (right - left) - 1))
  const tip = (t) => Math.pow(Math.abs(t), 7) * corner
  const curl = (u, a) => Math.max(0, 1 - Math.abs(u - a) / 0.22) ** 2.35
  const edgeY = (u) =>
    h * (0.026 * u - tip(u) - 0.039 * u * u - (hip ? 0.13 : 0.045) * (curl(u, left) + curl(u, right)))
  function pt(u, v) {
    const t = hipT(u),
      up = w * ridge * t
    const start = lerp(up, u * w, v)
    const sag = -h * (0.056 + 0.012 * Math.sin(t * 2.8)) + 0.24 * edgeY(u)
    const end = crown(t) * (1 - v) ** 2 + 2 * (1 - v) * v * sag + edgeY(u) * v * v
    return [start, end]
  }
  const fine = b.density * w > 112
  const small = b.density * w < 51
  const eave = (a, b, v = 1, extra = 0, n = fine ? 38 : 22) =>
    sample(n, (t) => {
      const p = pt(lerp(a, b, t), v)
      return [p[0], p[1] + extra]
    })
  const rafter = (u, a = 0, b = 1, dx = 0, dy = 0) =>
    sample(fine ? 9 : 5, (t) => {
      const [x, y] = pt(u, lerp(a, b, t))
      return [x + dx, y + dy]
    })
  const outer = Math.max(1.13, w * 0.024)
  const bottom = (u) => [u * w * 0.83, edgeY(u) * 0.58 + outer * 2.35]
  // A loaded brush leaves a pool beneath the ridge and separates into
  // streaks over the tiles. The gaps below follow the sweep of each hip.
  function inkTiles(steps) {
    const rand = b.bristle
    for (let j = 0; j < steps; j++) {
      const u = (j * 2 + rand() * 0.43) / steps - 1
      const v = Math.min(1, u + (1.1 + rand() * 0.9) / steps)
      const top = rand() * 0.24
      const tail = 0.49 + 0.51 * rand()
      const tone = rand() < 0.71 ? c.shadow : c.ivory
      shape(
        [...rafter(u, top, tail), ...rafter(v, top, tail * 0.87).reverse()],
        tone,
        0.04 + rand() * 0.16,
      )
      if (small && j % 2 === 0) continue
      line(rafter(u, top, tail), c.shadow, 0.48 + rand() * 0.61, 0.44 + 0.4 * rand())
      const start = 0.05 + rand() * 0.48
      line(
        rafter(u, start, start + 0.33 * rand(), 0.68),
        c.ivory,
        0.26 + 0.45 * rand(),
        0.13 + 0.36 * rand(),
      )
      if (fine) {
        const y = 0.54 + 0.34 * rand()
        line(rafter(v, y, y + 0.06, -0.18), c.cloud, 0.31, 0.48)
      }
    }
    // Short dry strokes along the lip stop before the upturned corners.
    for (let i = 0; i < w * 0.32; i++) {
      const a = -0.92 + 1.48 * rand()
      const z = Math.min(0.98, a + 0.11 + rand() * 0.51)
      const v = 0.07 + 0.65 * rand()
      const head = eave(a, z, v, 0, 7)
      const tail = eave(z, a, v, 0, 7).map(([x, y], j) => [
        x,
        y + (0.14 + rand() * 0.96) * Math.sin((j * Math.PI) / 7),
      ])
      shape([...head, ...tail], i % 3 ? c.shadow : c.ivory, 0.12 + 0.25 * rand())
    }
    for (let i = 0; i < w * 0.17; i++) {
      const start = -0.97 + 1.84 * rand()
      line(
        eave(start, Math.min(0.99, start + 0.035 + 0.23 * rand()), 0.94, -1.8 * rand(), 7),
        c.ivory,
        0.23 + 0.54 * rand(),
        0.15 + 0.42 * rand(),
      )
    }
  }
  local(x, y, 1, () => {
    const linework = eave(-1, 1)
    // Shadowed soffit and exposed rafter ends.
    shape(
      [...linework, ...sample(35, (t) => bottom(1 - 2 * t))],
      wash(0, -h * 0.5, 0, 4, c.ink, c.shadow, c.lacquer),
    )
    line(
      sample(34, (t) => bottom(1 - 2 * t)),
      c.shadow,
      0.58,
    )
    for (let k = -11; k <= 11; k += small || b.inkWash ? 2 : 1) {
      const u = k / 12,
        [a, z] = bottom(u),
        [d, f] = pt(u, 0.985)
      shape(
        [
          [a, z],
          [d, f],
          [d + 1, f],
          [a + 1.5, z],
        ],
        k % 2 === 0 ? c.red : c.gold,
        0.51,
      )
      oval(a, z, 1.04, 0.29, c.gilt, 0.58)
    }
    const full = [...rafter(-1), ...linework, ...rafter(1).reverse(), ...eave(1, -1, 0)]
    shape(
      full,
      b.inkWash
        ? wash(-w * 0.08, -h, 0, 0, c.ink, high, c.slate, c.tile, c.ink)
        : wash(0, -h, 0, 0.9, c.shadow, c.tile, high, c.slate, c.ink),
    )
    for (const [a, d, col, opacity] of [
      [-1, left, c.celadon, 0.15],
      [right, 1, c.shadow, 0.46],
    ]) {
      shape([...rafter(a), ...eave(a, d), ...rafter(d).reverse()], col, opacity)
    }
    const steps = Math.min(74, Math.max(12, Math.round(w * (plain ? 0.48 : 0.62))))
    if (b.inkWash) inkTiles(steps)
    else {
      const tiles = sample(steps, (t) => rafter(2 * t - 1))
      for (let j = 0; j < steps; j++) {
        const u = (j * 2) / steps - 1,
          q = u + 2 / steps
        const row = tiles[j],
          next = tiles[j + 1]
        const paint = rng() < 0.56 ? c.celadon : c.shadow,
          alpha = r(0.026, 0.134)
        if (!small || !plain) shape([...row, ...next.slice().reverse()], paint, alpha)
        line(row, c.shadow, plain ? 0.67 : 0.91, 0.72)
        const gleam = r(0.23, 0.54),
          v = r(0.25, 0.63),
          end = v + r(0.08, 0.27),
          shine = r(0.17, 0.58)
        if (fine || !plain)
          line(
            row.map(([x, y]) => [x + 0.44, y]),
            c.celadon,
            plain ? 0.34 : 0.44,
            gleam,
          )
        if (fine) {
          line(rafter(u, v, end, 0.35), edge, 0.35, shine)
          for (let t of [0.23, 0.45, 0.62, 0.76, 0.87]) {
            const bias = Math.sin(j * 17 + t) * 0.014
            const a = pt(u, t + bias),
              d = pt(q, t + bias)
            line([a, d], c.ink, 0.31, 0.62)
            line(
              [
                [a[0] + 0.42, a[1] + 0.39],
                [d[0] - 0.66, d[1] + 0.32],
              ],
              c.celadon,
              0.27,
              0.46,
            )
          }
        }
        if (!plain && j % 2 === 0) {
          const p = pt(u, 0.91),
            d = pt(q, 0.91)
          line([p, d], c.ink, 0.43, 0.57)
        }
      }
    }
    // Irregular snow shelves catch more light on the left faces.
    if (snow) {
      const strip = (v, e, alpha) => {
        const samples = Math.max(24, Math.round(w * 0.8))
        const one = sample(samples, (t) => pt(2 * t - 1, v + 0.012 * Math.cos(t * 134)))
        const two = sample(samples, (t) =>
          pt(1 - t * 2, e + 0.039 * Math.sin(t * 117) * Math.cos(t * 37)),
        )
        shape([...one, ...two], wash(0, -h, 0, -0.05 * h, c.snow, c.ice, c.snow), alpha)
      }
      strip(0.08, 0.87, 0.82)
      strip(0.57, 0.946, 0.8)
      for (let k = 0; k < w * 0.16; k++) {
        const [px, py] = pt(Math.sin(k * 11) * 0.94, 0.68 + 0.14 * Math.cos(k * 6.67))
        oval(px, py, 2.7 + Math.cos(k * 17), 0.73 + 0.28 * Math.sin(k * 61), c.snow, 0.63)
      }
    }
    for (const u of [-1, left, right, 1]) {
      const q = Math.sign(u)
      const width = plain ? 0.62 : 1.15
      line(rafter(u), c.shadow, width * 2.06, 0.97)
      line(rafter(u, 0, 1, -q * 0.2, -0.62), snow ? c.snow : copper, width, 0.94)
      line(rafter(u, 0.04, 0.93, 0.13, -1.04), edge, 0.35, b.inkWash ? 0.39 : 0.92)
      if (beasts && (u === -1 || u === 1)) {
        for (let k = 1; k <= 5; k++) {
          const [xx, yy] = pt(u, 0.13 * k + 0.14)
          const hh = ((1.54 + 0.29 * k) * w) / 120
          shape(
            [
              [xx - q * hh, yy],
              [xx, yy - hh * 0.88],
              [xx + q * hh * 0.75, yy - hh * 1.15],
              [xx + q * hh * 0.5, yy],
            ],
            c.ink,
          )
          oval(xx + hh * q * 0.38, yy - hh * 0.98, hh * 0.42, hh * 0.45, c.bronze)
          oval(xx + hh * q * 0.44, yy - hh * 1.21, hh * 0.22, hh * 0.19, c.gilt)
        }
      }
    }
    line(linework, c.shadow, outer * 1.78)
    line(eave(-1, 1, 1, -0.55), copper, outer * 0.69, b.inkWash ? 0.32 : 1)
    line(
      eave(-0.99, 0.99, 1, -1.14),
      snow ? c.snow : edge,
      plain ? 0.38 : 0.69,
      b.inkWash && !snow ? 0.52 : 0.97,
    )
    for (let k = 1; k < steps; k += small && plain ? 2 : 1) {
      const [a, q] = pt((k * 2) / steps - 1, 1)
      if (!small) oval(a, q + outer * 0.32, outer * 0.49, outer * 0.52, c.ink)
      if (!b.inkWash || k % 3 === 1)
        oval(a - 0.11, q + outer * 0.22, outer * 0.29, outer * 0.25, edge, b.inkWash ? 0.49 : 0.89)
    }
    for (const s of [-1, 1]) {
      const xx = s * w,
        hh = edgeY(s),
        scale = Math.min(1.26, w / 83 + 0.27)
      local(
        xx,
        hh,
        scale,
        () => {
          ctx.beginPath()
          ctx.moveTo(-8, 2.1)
          ctx.quadraticCurveTo(-1.3, 0.48, 1.7, -5.14)
          ctx.quadraticCurveTo(1.58, -1.05, -0.6, 1.28)
          ctx.lineTo(-5.4, 2.18)
          fill(c.ink)
          ctx.beginPath()
          ctx.moveTo(-6.2, 1.04)
          ctx.quadraticCurveTo(-1.1, -0.43, 1.1, -4.28)
          stroke(edge, 0.85)
          if (bells) {
            line(
              [
                [-3.53, 1.1],
                [-3.4, 5.46],
              ],
              c.ink,
              0.46,
            )
            shape(
              [
                [-5.12, 7.15],
                [-4.16, 4.72],
                [-3.29, 4.27],
                [-2.47, 5.08],
                [-1.82, 7.15],
              ],
              c.bronze,
            )
            line(
              [
                [-5.3, 7.14],
                [-1.57, 7.14],
              ],
              c.gilt,
              0.68,
            )
            line(
              [
                [-3.48, 7.2],
                [-3.05, 9.42],
              ],
              c.wood,
              0.45,
            )
            shape(
              [
                [-3.18, 8.12],
                [-2.03, 9.28],
                [-2.19, 11.25],
                [-4.38, 9.31],
              ],
              c.red,
            )
          }
        },
        s,
      )
    }
    if (ridge > 0.015) {
      const ridgePts = sample(28, (t) => [w * ridge * (2 * t - 1), crown(2 * t - 1)])
      line(ridgePts, c.ink, plain ? 2.18 : 3.18)
      line(
        ridgePts.map(([a, d]) => [a, d - 0.84]),
        snow ? c.snow : copper,
        plain ? 0.78 : 1.27,
      )
      for (const s of [-1, 1]) {
        const scale = plain ? 0.45 : Math.min(1.45, w / 103)
        local(
          w * ridge * s,
          crown(s),
          scale,
          () => {
            ctx.beginPath()
            ctx.moveTo(-7.21, -0.13)
            ctx.bezierCurveTo(-3.51, -1.1, 1.83, -4.62, -0.48, -8.87)
            ctx.quadraticCurveTo(4.14, -6.29, 3.6, -2.46)
            ctx.lineTo(6.23, -4.95)
            ctx.quadraticCurveTo(5.5, -0.45, 0.44, 1.03)
            fill(c.ink)
            ctx.beginPath()
            ctx.moveTo(-4.22, -0.17)
            ctx.quadraticCurveTo(1.9, -2.34, 0.23, -7.47)
            stroke(edge, 0.95)
            oval(2.08, -3.41, 0.78, 0.84, copper)
          },
          s,
        )
      }
    }
  })
}

export function finial(b, x, y, h, ornate = false) {
  const { c, local, bar, line, shape, oval, wash, lit, dark, light } = b
  local(x, y, h / 24, () => {
    const metal = wash(-4, 0, 4, 0, c.wood, c.bronze, c.gilt, c.gold, c.lacquer)
    shape(
      [
        [-5.29, 1],
        [-3.51, -1.88],
        [-2.19, -2.07],
        [-0.61, -16.3],
        [0.61, -16.3],
        [2.19, -2.07],
        [3.51, -1.88],
        [5.29, 1],
      ],
      c.ink,
    )
    bar(-0.61, -22.4, 1.2, 22, metal)
    for (let j = 0; j < (ornate ? 6 : 3); j++) {
      const z = -2.73 - j * (ornate ? 2.09 : 2.85),
        radius = 4.27 - j * (ornate ? 0.43 : 0.96)
      oval(0, z + 0.53, radius, 0.81, c.shadow)
      oval(0, z, radius, 0.75, metal)
    }
    if (!ornate) {
      oval(0, -11.38, 2.62, 3.15, metal)
      oval(0, -14.86, 1.83, 1.84, metal)
    }
    oval(0, -16.63, 1.35, 1.39, metal)
    oval(0, -19.08, 1.82, 1.83, c.bronze)
    oval(-0.28, -19.52, 1.12, 1.15, c.gilt)
    line(
      [
        [0, -20.1],
        [0, -23.9],
      ],
      c.bronze,
      0.76,
    )
    if (lit && !b.inkWash) light(0, -19, 7, 7, dark * 0.57)
  })
}
