// Tonal mountain study. Successive watery impressions form the mass, then a split
// brush leaves dry ridges and broken foliage. Limiting the darkest ink to the
// shoulders leaves untouched paper in the valley rather than a solid outline.
import { mix } from './palette.js'

export function inkPeak(b, p, o, top, base, span, variant, depth, snow, rich) {
  const { ctx, rand, r, pick, poly, path, gradient, line, dot, oval, broken } = b
  const h = base - top.y
  if (h < 5) return
  const wet = p.night > 0.46
  const pale = snow ? mix(p.mist, p.light, 0.34) : p.mist
  const ink = mix(p.ink, p.mist, depth * 0.55)
  const soot = mix(ink, p.blue, snow ? 0.6 : 0.26)
  const grey = mix(p.blue, p.mist, 0.29 + 0.39 * depth)
  const wash = mix(p.mist, grey, snow ? 0.34 : 0.62)
  const side = variant % 2 === 0 ? -1 : 1
  const silhouette = []
  const sample = (x, y) => [top.x + x * span * side, top.y + h * y]
  // Asymmetric shoulders, a receding spur and a rocky crown.
  const v = rand()
  const relief = [
    [-1, 1],
    [-0.89, 0.91],
    [-0.72, 0.86],
    [-0.59, 0.69],
    [-0.53, 0.59],
    [-0.42, 0.55],
    [-0.32, 0.31 + v * 0.13],
    [-0.235, 0.27],
    [-0.194, 0.16 + v * 0.05],
    [-0.11, 0.165],
    [-0.067, 0.056],
    [0, 0],
    [0.076, 0.027],
    [0.128, 0.1],
    [0.174, 0.21],
    [0.29, 0.26 + v * 0.13],
    [0.368, 0.45],
    [0.474, 0.48],
    [0.55, 0.615],
    [0.676, 0.7 - v * 0.071],
    [0.776, 0.83],
    [0.88, 0.88],
    [1, 1],
  ]
  const contour = relief.map(([x, y], i) => {
    let q = x
    if (y !== 0 && y !== 1) q += r(-0.039, 0.047)
    const scale = q < 0 ? 1.09 - 0.25 * v : 0.73 + v * 0.31
    return sample(q * scale, y === 0 || y === 1 ? y : Math.max(0.01, y + r(-0.06, 0.063)))
  })
  for (let i = 1; i < contour.length; i++) {
    const a = contour[i - 1],
      d = contour[i]
    const pts = broken(...a, ...d, Math.min(h * 0.031, 10) * r(0.33, 1.08), rich ? 4 : 3)
    for (let j = 0; j < pts.length - 1; j++) {
      pts[j][0] += r(-1.2, 1.2) * Math.min(h / 150, 1)
      silhouette.push(pts[j])
    }
  }
  silhouette.push(contour.at(-1))
  const baseInk = gradient(top.y, h, [grey, mix(wash, grey, 0.34), wash, pale, pale])
  poly(silhouette, baseInk, 0.95)
  const strokeCount = rich ? 8 : 3
  for (let i = 0; i < strokeCount; i++) {
    const offset = (rich ? 4 : 2) * r(0.4, 1.65)
    const ghost = silhouette.map(([a, c]) => [a + offset * r(-1, 1), c + offset * r(-1, 1)])
    poly(ghost, gradient(top.y, h, [grey, grey, grey + '78', grey + '00']), r(0.046, 0.11))
  }
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(...silhouette[0])
  for (const pt of silhouette) ctx.lineTo(...pt)
  ctx.closePath()
  ctx.clip()
  const crags = rich ? 24 : 11
  for (let i = 0; i < crags; i++) {
    const k = Math.floor(r(0.18, 0.82) * silhouette.length)
    const [x, y] = silhouette[k],
      relative = ((x - top.x) * side) / span
    const dx = span * r(0.11, 0.44) * (relative - 0.33)
    const dy = Math.min(base - y, r(0.21, 0.65) * h)
    const radius = span * r(0.023, 0.164)
    const col = relative < 0.051 ? pick([ink, soot, grey, ink]) : pick([pale, wash, soot, pale])
    const spine = broken(y - 1, x, y + dy, x + dx * side, span * r(0.018, 0.071), 4).map((q) =>
      q.reverse(),
    )
    const contour = spine.map(([a, c], j) => [
      a + side * (Math.sin((Math.PI * j) / 16) + 0.16) * radius * r(0.57, 1),
      c,
    ])
    poly([...spine, ...contour.reverse()], gradient(y, dy, [col, col + '96', col + '00']), r(0.21, 0.65))
    if (i % 6 === 0) path(spine, gradient(y, dy, [col, col + '98', col + '00']), 1.42, 0.45)
    for (let j = 0; j < (rich ? 12 : 5); j++) {
      const off = side * radius * rand(),
        sz = r(0.56, 1.43)
      const d = spine.map(([u, v]) => [u + off + r(-2, 2), v + r(-1, 3)])
      const e = pick([ink, soot, pale, grey])
      const left = Math.floor(r(0, 12)),
        len = Math.floor(r(2, 8))
      path(d.slice(left, left + len), e, sz, r(0.075, 0.39))
    }
  }
  // Broken moss dots along the shoulders, using the slope of the same contour.
  for (let i = 0; i < (rich ? 128 : 33); i++) {
    let [x, y] = pick(silhouette)
    const dy = rand() ** 2 * h * 0.15
    y += dy
    const a = rand()
    for (let j = 0; j < 4; j++) {
      let px = x + r(-6, 6),
        py = y + r(-4, 4)
      oval(px, py, r(0.42, 3.24), r(0.4, 1.63), r(-0.66, 0.47), a > 0.71 ? pale : ink, r(0.085, 0.58))
    }
  }
  if (snow) {
    poly(
      [...silhouette, ...silhouette.map(([u, v]) => [u - side * r(0, 10), v + r(1, 11)]).reverse()],
      p.light,
      0.81,
    )
  }
  const fade = gradient(top.y, h, [pale + '00', pale + '00', pale + '22', pale + '90', pale + 'f6'])
  ctx.fillStyle = fade
  ctx.fillRect(top.x - span * 1.6, top.y - 10, 3.2 * span, h + 19)
  ctx.restore()
  const trees = rich ? 70 : 14
  for (let i = 0; i < trees; i++) {
    const k = Math.floor(r(0.17, 0.78) * silhouette.length)
    const [x, y] = silhouette[k]
    const u = (y - top.y) / h
    if (u > 0.69) continue
    const strength = Math.max(0.04, (1 - u) ** 2 * (1 - depth))
    if (rand() < 0.46 && h > 95 && Math.abs(x - top.x) > 3) {
      const height = r(2, Math.min(16, h * 0.055))
      const c = mix(ink, pale, 1 - strength)
      o.pine(x, y + 3, height, c)
      if (rand() < 0.3) o.pine(x + 4, y + 4, height * 0.73, c)
    }
    if (rand() < 0.32)
      path(silhouette.slice(k, k + Math.round(r(2, 9))), ink, r(0.47, 1.3), 0.77 * strength)
    dot(x, y, r(0.8, 2.1), ink, 0.72 * strength)
  }
}
