import { inkPeak } from './wash.js'
import { clamp } from '../world.js'
import { mix } from './palette.js'

// Each ridge has a broken silhouette, traversing veins, axe-cut rock faces and
// moss dots. The ridges are painted from back to front and washed into the mist.
export function rock(b, p, o, top, base, span, seedStyle, depth, snow, detail) {
  if (p.inkWash) return inkPeak(b, p, o, top, base, span, seedStyle, depth, snow, detail)
  const { ctx, r, rand, pick, path, poly, dot, line, gradient, broken, rect } = b
  const { x, y } = top,
    h = base - y
  if (h < 3) return
  const c = mix(p.deep, p.blue, 0.24),
    shadow = mix(p.ink, p.deep, 0.45)
  const bright = mix(p.ochre, p.mist, 0.25)
  const sky = p.mist
  const style = seedStyle % 4
  const lightSign = top.nx > 0.53 ? -1 : 1
  const side = (s, rad) => {
    const pts = [[x, y]],
      n = 9
    let dx = x,
      dy = y
    for (let j = 1; j <= n; j++) {
      let t = j / n
      let d = t ** (0.92 + 0.42 * rand() + (style === 0 ? 0.37 : 0))
      d = Math.min(0.91, Math.max(((dx - x) * s) / rad + 0.031, d))
      const xx = x + s * rad * (j === n ? 1 : d)
      const yy = y + h * (j === n ? 1 : (j + r(-0.65, 0.68)) / n)
      pts.push(...broken(dx, dy, xx, yy, Math.min(16, h * r(0.018, 0.064)), detail ? 5 : 3).slice(1))
      dx = xx
      dy = yy
    }
    return pts
  }
  let a = side(-1, span * r(0.81, 1.17)),
    d = side(1, span * r(0.78, 1.1))
  const q = a.reverse().concat(d.slice(1))
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(q[0][0], base)
  for (const u of q) ctx.lineTo(...u)
  ctx.closePath()
  ctx.clip()
  const fill = gradient(
    y,
    h,
    snow
      ? [p.light, p.green, p.jade, p.blue, p.mist]
      : [p.blue, p.jade, mix(p.green, p.jade, 0.4), p.green, p.mist],
  )
  rect(x - 1.5 * span, y - h * 0.17, 3 * span, 1.2 * h, fill)
  let shadowWidth = span * (0.66 + 0.2 * rand())
  const turn = broken(y, x, base, x - lightSign * span * r(0.2, 0.78), span * 0.09, 6).map(([v, u]) => [
    u,
    v,
  ])
  poly([...turn, [x - lightSign * span * 1.3, base], [x - lightSign * span * 1.3, y]], shadow, 0.5)
  // Mineral bands, cliff fissures and narrow pools of gold.
  let cnt = detail ? Math.min(165, 55 + span * 0.56) : 28
  for (let j = 0; j < cnt; j++) {
    let [sx, sy] = pick(q),
      k = (sx - x) / span
    const e = base + 6
    const end = sx + (k * 1.1 + 0.06 * lightSign) * r(0.08, 0.59) * shadowWidth
    let rr = r(0.028, 0.21) * span
    let valley = broken(sy, sx, e, end, rr * 0.5, 4).map(([v, u]) => [u, v])
    const sunlit = k * lightSign > 0
    const color = sunlit
      ? pick([p.green, p.green, p.ochre, p.blue, p.deep, bright, p.jade])
      : pick([shadow, shadow, p.blue, p.pine, p.jade, c])
    poly([...valley, [end - lightSign * rr, e], [sx - lightSign * rr * 0.24, sy]], color, r(0.04, 0.32))
    path(valley, pick([p.gold, p.ink, shadow]), r(0.6, 1.6), r(0.08, 0.28))
    if (detail && j % 5 === 0) {
      for (let q = 1; q < valley.length; q++) {
        let [a1, a2] = valley[q - 1],
          [b1, b2] = valley[q]
        line(a1 + 1, a2, b1 + 1, b2, bright, 0.73, r(0.07, 0.23))
      }
    }
  }
  const area = span * h
  const strokes = detail ? Math.min(2100, 160 + area * 0.019) : 105
  for (let j = 0; j < strokes; j++) {
    let [sx, sy] = pick(q),
      k = (sx - x) / span
    const jv = rand()
    sy += (base - sy) * jv * jv * 1.1
    const len = r(3, h * 0.13),
      end = sx + (k * 0.56 + r(-0.19, 0.27)) * len + r(-5, 6)
    const branch = broken(sy, sx, sy + len, end, r(0.65, 3.2), 3).map(([v, u]) => [u, v])
    const col = pick([shadow, p.deep, p.deep, p.pine, bright, p.green, p.gold])
    path(branch, col, r(0.34, 1.85), r(0.11, 0.51))
    if (j % 3 === 0) dot(sx, sy, r(0.45, 2.15), p.ink, r(0.09, 0.37))
  }
  for (let j = 0; j < (detail ? 780 : 110); j++) {
    let [u, v] = pick(q),
      ox = r(-0.015, 0.015) * span
    let moss = pick([p.ink, p.deep, p.pine, p.green, p.ochre, p.gold, bright])
    dot(u + ox, v + r(-1, Math.min(h * 0.15, 28)), r(0.4, 2.8), moss, r(0.16, 0.68))
  }
  if (snow) {
    const edge = q.map(([a, v]) => [a, v + r(4, 13)])
    poly([...q, ...edge.reverse()], p.light, 0.85)
    for (let j = 0; j < 220; j++) {
      let [u, v] = pick(q)
      dot(u, v + r(0, 18), r(0.4, 3.4), p.light, r(0.15, 0.94))
    }
  }
  rect(
    x - 1.4 * span,
    y - h * 0.1,
    2.8 * span,
    h * 1.1,
    gradient(y, h, [sky + '00', sky + '00', sky + '00', sky + '57', sky + 'e6']),
  )
  ctx.restore()
  path(q, p.ink, 1, 1 - depth * 0.8)
  path(
    q.map(([u, v]) => [u, v + 1.4]),
    snow ? p.light : p.gold,
    snow ? 2 : 1,
    0.77 - depth * 0.46,
  )
  const n = detail ? Math.round(span * 0.36) : 18
  for (let j = 0; j < n; j++) {
    let [u, v] = pick(q)
    if (v > y + 6 && v < base - 10) o.pine(u, v + 3, r(3, Math.min(17, h * 0.17)), p.pine)
  }
  if (depth > 0) poly([...q, [q.at(-1)[0], base], [q[0][0], base]], p.mist, depth * 0.64)
}

export function background(b, p, W, H, lake, center) {
  const { r, poly, gradient, broken, path, rect, rand } = b
  for (let i = 0; i < 6; i++) {
    const a = []
    const base = lake - H * (0.225 - i * 0.048)
    const scale = H * (0.1 + 0.011 * i)
    let u = -20,
      v = base - r(0.4, 1.4) * scale
    const bias = r(1, 8)
    while (u < W + 25) {
      const x = u + r(17, 68)
      const t = x / W
      const k = clamp(
        1 - 0.85 * Math.exp(-(((t - center) * 7.8) ** 2)) - 0.65 * Math.exp(-(((t - 0.084) * 9) ** 2)),
        0.1,
        1,
      )
      const y =
        base -
        scale *
          k *
          (0.75 + 0.23 * Math.sin(x * 0.023 + bias) + 0.3 * Math.sin(x * 0.008 + bias) + r(-0.32, 0.45))
      a.push(...broken(u, v, x, y, r(4, 17), 4).slice(0, -1))
      u = x
      v = y
    }
    let tone = mix(p.blue, p.green, rand() * 0.44)
    poly(
      [...a, [W, lake + 5], [0, lake + 5]],
      gradient(base - scale * 1.6, scale * 1.81, [tone, mix(tone, p.water, 0.4), p.mist]),
      0.12 + i * 0.067,
    )
    path(a, p.gold, 0.75, 0.33)
    rect(
      0,
      base - 0.7 * scale,
      W,
      1.1 * scale,
      gradient(base - 0.7 * scale, 1.1 * scale, [p.mist + '00', p.mist + 'a0', p.mist + '00']),
    )
  }
}
