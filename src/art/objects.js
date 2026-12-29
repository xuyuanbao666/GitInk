import { mix } from './palette.js'
import { clamp } from '../world.js'
export function objects(b, p, season) {
  const { ctx, rand, r, pick, path, poly, dot, oval, glow, gradient, rect, line, broken } = b
  const winter = season === 3
  const lantern = mix('#bd4c24', '#ffd278', p.night)
  const lamp = mix('#ecc57b', '#fff0a1', p.night)
  function pine(x, y, h, c, full = false) {
    const sl = r(-0.21, 0.21)
    const lean = h * sl
    poly(
      [
        [x - h * 0.034, y + 1],
        [x + lean, y - h],
        [x + h * 0.035, y + 1],
      ],
      c,
    )
    const n = full ? 13 : 7
    for (let j = 1; j < n; j++) {
      let t = j / n,
        u = x + lean * (1 - t),
        v = y - h * (1 - t * 0.86),
        w = h * (0.12 + t) * r(0.12, 0.31)
      for (const sign of [-1, 1]) {
        let tx = u + w * sign * r(0.58, 1.05),
          ty = v - h * r(0.015, 0.08)
        poly(
          [
            [u - sign * h * 0.02, v - h * 0.13],
            [tx, ty],
            [u + w * sign * 0.36, v + h * 0.01],
            [u, v],
          ],
          c,
          r(0.76, 1),
        )
        if (full) {
          for (let q = 0; q < 4; q++) {
            let a = rand(),
              xx = tx + (u - tx) * a,
              yy = ty - h * r(0, 0.06)
            oval(
              xx,
              yy,
              h * r(0.034, 0.092),
              h * r(0.018, 0.04),
              r(-0.5, 0.4),
              pick([c, c, p.leaf]),
              0.93,
            )
            if (winter) oval(xx, yy - h * 0.021, h * 0.064, h * 0.016, -0.1, p.light, 0.91)
          }
        }
      }
    }
  }
  function foliage(x, y, size, blossom) {
    const colors = blossom ? [p.shadow, p.bloom, p.light, p.bloom] : [p.pine, p.leaf, p.pine, p.green]
    const n = Math.round(size * 1.8) + 4
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2,
        t = Math.sqrt(rand()),
        rx = x + Math.cos(a) * t * size,
        ry = y + Math.sin(a) * t * size * 0.56
      oval(
        rx,
        ry,
        r(0.09, 0.31) * size + 0.3,
        r(0.06, 0.19) * size + 0.2,
        r(-0.65, 0.65),
        pick(colors),
        r(0.63, 1),
      )
    }
    for (let k = 0; k < n * 0.65; k++) {
      dot(
        x + r(-0.8, 0.8) * size,
        y - r(0, 0.5) * size,
        r(0.032, 0.125) * size,
        winter ? p.light : pick([p.gold, p.light, p.bloom]),
        r(0.2, 0.86),
      )
    }
  }
  function tree(x, y, size, bend, blossom) {
    let bark = mix(p.deep, p.pine, 0.6)
    function limb(x, y, ang, len, w, depth) {
      const a = ang + r(-0.22, 0.22),
        u = x + Math.cos(a) * len,
        v = y + Math.sin(a) * len
      const m = x + Math.cos(ang - 0.2) * len * 0.54,
        n = y + Math.sin(ang - 0.2) * len * 0.54
      path(
        [
          [x, y],
          [m, n],
          [u, v],
        ],
        bark,
        w,
      )
      if (depth > 1)
        path(
          [
            [x - w * 0.26, y],
            [m - w * 0.26, n],
            [u, v],
          ],
          p.gold,
          w * 0.11,
          0.74,
        )
      if (depth === 0) {
        foliage(u, v, len * r(0.56, 1.03), blossom)
        return
      }
      limb(u, v, a + r(-0.61, 0.24), len * r(0.64, 0.95), w * 0.63, depth - 1)
      limb(m, n, a + r(0.3, 1.0), len * 0.75, w * 0.48, depth - 1)
    }
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(bend, 1)
    limb(0, 0, -1.52, size * 0.36, size * 0.068, 3)
    limb(0, -size * 0.18, -0.85, size * 0.34, size * 0.045, 3)
    ctx.restore()
  }
  function roof(x, y, radius, h) {
    const a = radius,
      b = h
    const cap = winter ? p.light : p.gold
    const d = mix(p.blue, p.deep, 0.68)
    const ridge = [
      [-1, -0.38],
      [-0.84, -0.14],
      [-0.57, -0.21],
      [-0.27, -0.49],
      [0, -1],
      [0.27, -0.49],
      [0.57, -0.21],
      [0.84, -0.14],
      [1, -0.38],
    ]
    const points = ridge.map(([i, j]) => [x + a * i, y + b * j])
    poly([...points, [x + a * 0.75, y + b * 0.09], [x, y + b * 0.16], [x - a * 0.75, y + b * 0.09]], d)
    for (let k = -8; k <= 8; k++) {
      line(
        x + k * a * 0.022,
        y - b * (0.86 - 0.046 * Math.abs(k)),
        x + a * k * 0.096,
        y - b * 0.035,
        p.jade,
        0.8,
        0.45,
      )
    }
    path(points, cap, Math.max(0.7, a * 0.044), winter ? 0.95 : 0.85)
    path(
      [
        [x - a * 0.94, y - b * 0.18],
        [x - a * 0.65, y + b * 0.045],
        [x, y + b * 0.08],
        [x + a * 0.65, y + b * 0.045],
        [x + a * 0.94, y - b * 0.18],
      ],
      p.ink,
      a * 0.064,
    )
    line(x - a * 0.62, y + b * 0.1, x + a * 0.62, y + b * 0.1, p.gold, 0.81)
    for (const i of [-1, 1]) {
      let q = x + i * a
      path(
        [
          [q - i * a * 0.19, y - b * 0.13],
          [q, y - b * 0.37],
          [q + i * a * 0.045, y - b * 0.57],
        ],
        d,
        Math.max(0.72, 0.042 * a),
      )
      dot(q, y - b * 0.37, Math.max(0.6, a * 0.04), cap)
    }
  }
  function tower(x, y, s = 1, stories = 5, light = true) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    poly(
      [
        [-25, 1],
        [-20, -8],
        [20, -8],
        [25, 1],
      ],
      p.ink,
    )
    rect(-22, -10, 44, 3, p.gold)
    let level = -9
    for (let j = 0; j < stories; j++) {
      let a = 36 - j * 2.7,
        b = (j === 0 ? 24 : 17) - j * 0.62
      const h = level - b,
        w = a * 0.53
      rect(-w, h, 2 * w, b, mix(p.ink, '#8b4125', 0.49))
      rect(-w, h, w * 0.46, b, p.deep, 0.83)
      for (let k = -2; k < 3; k++) {
        const u = k * w * 0.356
        rect(u - w * 0.098, h + b * 0.28, 0.196 * w, b * 0.58, light ? lamp : p.deep)
        line(u, h + b * 0.26, u, h + b * 0.88, p.ink, 0.92)
        line(u - 0.105 * w, h + b * 0.48, u + 0.105 * w, h + b * 0.48, p.ink, 0.68)
      }
      for (const k of [-1, 1]) {
        rect(k * w * 0.9 - 1.15, h, 2.3, b, p.ink)
        if (light) {
          line(k * w * 1.25, h, k * w * 1.25, h + b * 0.5, p.gold, 0.75)
          oval(k * w * 1.25, h + b * 0.53, 1.8, 2.5, 0, lantern)
        }
      }
      if (light) glow(0, h + b * 0.65, a * 0.7, b * 1.22, '#ffad45', p.night * 0.38)
      rect(-a * 0.67, level - 2, a * 1.34, 2, p.ink)
      rect(-a * 0.67, level - 3, a * 1.34, 1, p.gold)
      roof(0, h, a, j === stories - 1 ? 23 : 13)
      level = h - 3
    }
    line(0, level - 18, 0, level - 39, p.ink, 1.4)
    for (let n = 0; n < 4; n++) dot(0, level - 21 - n * 4, 3 - n * 0.53, p.gold)
    dot(0, level - 39, 1.95, lamp)
    ctx.restore()
  }
  function village(x, y, s, n, lightCount) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    for (let k = 0; k < n; k++) {
      const dx = (k - (n - 1) / 2) * 25 + r(-2, 2),
        dy = r(-4, 2),
        w = r(14, 20),
        h = r(9, 15)
      rect(dx - w * 0.7, dy - h, w * 1.4, h, p.mist)
      rect(dx - w * 0.7, dy - h, w * 0.34, h, p.ink, 0.52)
      rect(dx - w * 0.2, dy - h * 0.62, w * 0.28, h * 0.62, p.deep)
      for (let j = 0; j < 2; j++) {
        rect(
          dx + w * (0.22 + 0.24 * j),
          dy - h * 0.68,
          w * 0.17,
          h * 0.42,
          k < lightCount ? lamp : p.ink,
        )
      }
      roof(dx, dy - h, w, w * 0.52)
      if (k < lightCount) {
        dot(dx - w * 0.6, dy - h * 0.56, 1.75, lantern)
        glow(dx, dy - h * 0.45, w, h, '#fbb44a', 0.65 * p.night)
      }
    }
    ctx.restore()
  }
  function bridge(x, y, s) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    const arc = (x1, y1, w, h) =>
      Array.from({ length: 33 }, (_, i) => [
        x1 - w + 2 * w * (i / 32),
        y1 - h * Math.sin((Math.PI * i) / 32) ** 0.65,
      ])
    const deck = arc(0, 1, 100, 29),
      rail = arc(0, -6, 100, 29)
    const gaps = [-65, 0, 65].flatMap((u) => arc(u, 1, u === 0 ? 32 : 18, u === 0 ? 23 : 8)).reverse()
    poly([...deck, ...gaps], p.ink)
    path(deck, p.gold, 1.35)
    path(rail, p.ink, 1.4)
    for (let i = 0; i < 33; i += 2) {
      line(...deck[i], ...rail[i], p.ink, 1.7)
      dot(rail[i][0], rail[i][1] - 1, 1.25, p.gold)
    }
    ctx.restore()
  }
  return { pine, tree, foliage, tower, village, bridge }
}
