import { clamp, random } from '../world.js'

// A week keeps its place in calendar order. Part of the horizontal distance
// comes from real gaps between days; the rest keeps adjacent summits legible.
export function compose(world, aspect) {
  const s = world.scene,
    skinny = aspect < 0.9,
    wide = aspect > 2.15
  const W = skinny ? 960 : wide ? 1860 : 1512,
    H = W / aspect
  const lake =
    H *
    ((skinny ? 0.617 : 0.665) +
      0.033 * s.density -
      0.058 * (s.opening - 0.45) +
      0.022 * (s.pigment - 0.5))
  const n = world.peaks.length
  const rows = n <= 10 ? 1 : Math.ceil(n / 9)
  const crowded = clamp((n - 7) / 30)
  const width = clamp((skinny ? 1.61 : 1.16) / Math.min(n, 10), 0.092, skinny ? 0.295 : 0.245)
  const peaks = world.peaks.map((week, i) => {
    const r = random((week.pattern || 0) ^ world.seed ^ Math.imul(i + 1, 1777))
    const t = week.position ?? 0.5
    const temporal = n === 1 ? 0.67 : 0.28 + 0.2 * s.gap
    const u = (n === 1 ? 0.5 : i / (n - 1)) * (1 - temporal) + temporal * t
    const jitter = (r() - 0.5) * (n === 1 ? 0.13 : 0.135 / (n - 1))
    let nx = 0.187 + 0.714 * u + jitter + 0.09 * s.bend
    if (skinny) nx = 0.06 + nx * 0.91
    nx = clamp(nx, 0.153, 0.933)
    const depth = n <= 10 ? 0 : ((i + Math.floor(i / rows / 3)) % rows) / rows
    const major = i === world.maxIndex
    const concentrated = week.value ? week.busiest / week.value : 0
    const rangeRhythm =
      1 -
      crowded *
        (0.11 + 0.108 * Math.sin(u * (10 + s.width * 4) + s.harbor * 1.35) + 0.044 * Math.cos(u * 6.28))
    const exposure = major ? 1 : (0.75 + r() * 0.25) * (1 - 0.28 * depth) * rangeRhythm
    const margin = nx < 0.224 ? 0.62 + 4.7 * (nx - 0.143) : 1
    const height =
      (0.055 + week.height * (skinny ? 0.274 : 0.36) + 0.085 * s.peakMass * week.height) *
      exposure *
      margin
    const ny = lake / H - height
    const span = width * W * s.width * (0.77 + r() * 0.3 + (0.32 * week.days) / 7 - 0.1 * concentrated)
    return {
      nx,
      ny,
      x: nx * W,
      y: ny * H,
      span,
      depth,
      i,
      size: week.value,
      style: Math.floor(r() * 100),
      flip: r() < 0.5,
      weight: concentrated,
      outline: r(),
      crowded,
    }
  })
  // Keep the sun over an open valley even when there are 53 or 54 active weeks.
  const aim = 0.252 + s.sunlight * 0.549
  let center = 0.5,
    headroom = 0,
    best = -Infinity
  const sunlightY = 0.245 + 0.075 * (s.pigment - 0.5)
  for (let i = 0; i < 93; i++) {
    const x = skinny ? 0.329 + i * 0.00514 : 0.253 + i * 0.00617
    const gap = Math.min(
      ...peaks.map((q) => Math.hypot((x - q.nx) * aspect, Math.max(q.ny - sunlightY, 0))),
    )
    const score = Math.min(gap, 0.23) - Math.abs(aim - x) * 0.51
    if (score > best) {
      center = x
      headroom = gap
      best = score
    }
  }
  const sun = {
    x: center * W,
    y: Math.max(skinny ? 0.199 : 0.173, sunlightY - Math.max(0.18 - headroom, 0) * 0.65) * H,
    r: Math.min(H * (0.066 + 0.019 * s.pigment), W * (skinny ? 0.093 : 0.055)),
  }
  const falls = peaks
    .filter((q) => q.size > 0 && q.ny < lake / H - 0.166 && world.peaks[q.i].streak >= 2)
    .sort((a, b) => world.peaks[b.i].streak - world.peaks[a.i].streak || b.size - a.size)
    .slice(0, 3)
    .map((q, j) => {
      const sign = q.nx > 0.52 ? -1 : 1
      const dx = sign * Math.min(q.span * 0.127, (lake - q.y) * 0.135)
      return {
        i: q.i,
        x: q.x + dx,
        y: q.y + (lake - q.y) * (0.44 + 0.1 * j - 0.09 * s.persistence),
        bottom: lake - H * 0.044,
        width: clamp(1.5 + Math.sqrt(world.peaks[q.i].streak) * 1.19, 2.3, 10.3),
      }
    })
  const shoreSide = s.bank
  const bankX = shoreSide === 1 ? s.bankPosition : 1 - s.bankPosition
  const boatX = skinny
    ? 0.5 + shoreSide * (0.057 + 0.072 * (s.skiff - 0.5))
    : clamp(0.5 + (s.skiff - 0.5) * 0.49, 0.35, 0.65)
  const boatY = lake + (0.29 + 0.058 * s.strength) * (H - lake)
  return { W, H, skinny, lake, peaks, sun, falls, bankX, boatX, boatY }
}
