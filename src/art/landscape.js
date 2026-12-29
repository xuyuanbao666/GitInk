import { compose } from './composition.js'
import { hasInk } from './impressions.js'
import { brushPanorama, riverBanks, cinnabar } from './song.js'
import { drawPlace } from '../scroll/places.js'
import { inkBanks } from './inkbanks.js'
import { brushes } from './brush.js'
import { objects } from './objects.js'
import { palette, mix } from './palette.js'
import { rock, background } from './terrain.js'
import { random, clamp } from '../world.js'

export function layout(world, aspect) {
  if (world.scene) return compose(world, aspect)
  const skinny = aspect < 0.9,
    wide = aspect > 2.15
  const W = skinny ? 960 : wide ? 1860 : 1512,
    H = W / aspect,
    lake = H * (skinny ? 0.638 : 0.686)
  const rng = random(world.seed ^ 983429)
  const n = world.peaks.length
  const xs = n === 7 ? [0.183, 0.307, 0.446, 0.579, 0.683, 0.796, 0.91] : null
  const spacing = 0.793 / Math.max(n - 1, 1)
  const radius = clamp((skinny ? 1.64 : 1.14) / Math.min(n, 10), 0.101, skinny ? 0.272 : 0.225)
  const trackCount = n > 10 ? Math.ceil(n / 10) : 1
  const peaks = world.peaks.map((d, i) => {
    let nx =
      xs?.[i] ??
      (n === 1
        ? 0.35
        : n === 2
          ? [0.34, 0.75][i]
          : n === 3
            ? [0.265, 0.49, 0.775][i]
            : 0.18 + i * spacing)
    if (!xs && n > 3 && i > 0 && i < n - 1) nx += spacing * 0.24 * (rng() - 0.5)
    if (skinny && nx < 0.51) nx += 0.108 * (0.51 - nx)
    const depth = n <= 10 ? 0 : ((i + Math.floor(i / trackCount / 3)) % trackCount) / trackCount
    const exposure = n <= 10 ? 1 : 0.71 + 0.29 * rng()
    const protectedZone = nx < 0.235 ? clamp(0.73 + (nx - 0.18) * 5) : 1
    const h = (0.079 + d.height * (skinny ? 0.319 : wide ? 0.421 : 0.422)) * exposure * protectedZone
    const ny = lake / H - h
    return {
      nx,
      ny,
      x: nx * W,
      y: ny * H,
      span: radius * W * (0.87 + rng() * 0.33),
      depth,
      i,
      size: d.value,
      style: Math.floor(rng() * 100),
    }
  })
  // Choose the largest opening in the ridge for the sun, near the golden section.
  let center = 0.504,
    best = -Infinity
  for (let x = 0.414; x < 0.696; x += 0.006) {
    let nearest = Math.min(
      ...peaks.map((q) => Math.hypot((x - q.nx) * aspect, Math.max(q.ny - 0.274, 0))),
    )
    let score = nearest - 0.58 * Math.abs(0.508 - x)
    if (score > best) {
      center = x
      best = score
    }
  }
  let sun = {
    x: center * W,
    y: Math.max(0.174, 0.302 - Math.max(0, 0.16 - best) * 0.91) * H,
    r: Math.min(H * 0.077, W * (skinny ? 0.094 : 0.062)),
  }
  const falls = peaks
    .filter((q) => q.size > 0 && q.ny < 0.488 && world.peaks[q.i].streak >= 2)
    .sort((a, b) => b.size - a.size)
    .slice(0, 3)
    .map((q, j) => {
      const px = q.x + q.span * (q.nx > 0.53 ? -0.16 : 0.17)
      const py = q.y + (lake - q.y) * (0.56 - 0.175 * clamp(world.peaks[q.i].streak / 10) + 0.06 * j)
      return {
        x: px,
        y: py,
        bottom: lake - H * 0.039,
        width: clamp(1 + world.peaks[q.i].streak * 0.63, 2.3, 11),
      }
    })
  return { W, H, lake, peaks, sun, falls, skinny }
}

function paintHeavens(b, p, g, world) {
  const { W, H, lake, sun } = g
  const { r, rand, rect, glow, dot, line, gradient, broken, path, poly } = b
  rect(0, 0, W, H, gradient(0, lake, [p.zenith, p.paper, p.haze, p.mist]))
  const n = p.night
  if (n > 0) {
    const stars = random(world.seed ^ 132)
    for (let i = 0; i < Math.min(world.knownStars, 500); i++) {
      const x = stars() * W,
        y = stars() * H * 0.53,
        r = stars() * 1.7 + 0.82
      glow(x, y, r * 6, r * 6, '#ffd490', 0.5 * n)
      dot(x, y, r, '#fff2c2', n)
    }
  }
  const { x, y, r: r0 } = sun
  if (p.inkWash) {
    cinnabar(b, p, x, y, r0 * 0.82 * (p.sunScale || 1))
    if (p.rain) {
      glow(x, y, r0 * 2.14, r0 * 1.96, p.mist, 0.65)
      glow(x, y + r0 * 0.16, r0 * 3.4, r0 * 0.45, p.paper, 0.4)
    }
    return
  }
  glow(x, y, r0 * 3.8, r0 * 3.4, p.sun2, p.inkWash ? 0.068 : 0.37)
  glow(x, y, r0 * 1.54, r0 * 1.54, p.haze, 0.88)
  dot(x, y, r0, gradient(y - r0, 2 * r0, [p.sun, p.sun2]))
  for (let i = 0; i < 140; i++) {
    const a = rand() * Math.PI * 2,
      d = rand() * r0 * 0.92
    dot(x + Math.cos(a) * d, y + Math.sin(a) * d, r(1, 5), p.haze, r(0.015, 0.11))
  }
  for (let j = 0; j < 38; j++) {
    const u = x + r(-1.28, 1.28) * r0,
      v = y + r(0.04, 0.96) * r0
    line(u - r(5, 80), v, u + r(7, 82), v, p.paper, r(0.5, 1.9), r(0.06, 0.44))
  }
  // Paper-thin trails of cloud, stretching horizontally like dry brush.
  for (let j = 0; j < 35; j++) {
    const dx = r(0, W),
      dy = r(0.108, 0.545) * H,
      w = r(90, 340),
      h = r(4, 26)
    glow(dx, dy, w, h, p.mist, r(0.05, 0.46))
    for (let k = 0; k < 5; k++) {
      let a = broken(dx - w * 0.6, dy, dx + w * 0.6, dy + r(-7, 4), r(1, 4), 4)
      path(a, p.mist, r(0.7, 2.3), r(0.09, 0.36))
    }
  }
}
function mist(b, p, W, H, y, a, h) {
  b.rect(0, y - h, W, h * 2, b.gradient(y - h, h * 2, [p.mist + '00', p.mist, p.mist + '00']), a)
}
function shore(b, p, o, g, world, season) {
  const { W, H, lake, skinny } = g
  const { ctx, path, rect, poly, dot, oval, rand, r, pick, line, broken, gradient, glow } = b
  const zoom = clamp(Math.min(W / 1370, H / 800), 0.72, 1.41)
  const lightCount = world.knownReleases
  const buildings = Math.min(world.repos.length, 28)
  let built = 0
  for (let side of [-1, 1]) {
    let offset = side === 1 ? 0 : W,
      span = W * (side === 1 ? 0.335 : 0.399)
    for (let j = 0; j < 3; j++) {
      const y = lake + Math.min(H, W * 0.75) * (j * 0.032 - 0.019),
        drop = Math.min(H * (0.083 + 0.038 * j), span * 0.34)
      let bank = broken(0, y - drop * 0.76, span, y - 1, drop * 0.22, 7).map(([u, v]) => [
        offset + u * side,
        Math.min(y, v - drop * 0.07),
      ])
      const full = [...bank, [offset + side * (span + 24), y], [offset, y + 3]]
      const deep = mix(p.jade, p.ink, 0.3 * j)
      poly(full, gradient(y - drop, drop, [p.pine, deep, p.green]), 0.55 + j * 0.19)
      path(bank, p.gold, 1, 0.79)
      line(offset, y, offset + side * (span + 24), y, p.ochre, 1.8)
      for (let m = 0; m < 103; m++) {
        let [x, v] = pick(bank)
        if (v < y - 3)
          o.pine(
            x,
            v + 3,
            r(4, 26) * zoom * (1.19 - (Math.abs(x - offset) / span) * 0.73),
            mix(deep, p.pine, 0.33),
            false,
          )
      }
      if (j === 0 && side === 1 && world.longest > 1) {
        const zx = Math.min(W / 1460, 0.91) * 0.85,
          xx = W * 0.289
        if (p.inkWash) {
          ctx.save()
          ctx.translate(xx, y + 1)
          ctx.scale(zx * 0.46, zx * 0.46)
          drawPlace(ctx, 'bridge', { palette: p, seed: world.seed, season, lit: lightCount > 0 })
          ctx.restore()
        } else o.bridge(xx, y + 1, zx)
        const end = xx + 94 * zx
        poly(
          [
            ...broken(end - 23 * zx, y, end + 45 * zx, y, 3.6, 4).map(([a, v], i) => [
              a,
              v - 5 * Math.sin((Math.PI * i) / 16),
            ]),
            [end + 45 * zx, y + 1],
          ],
          deep,
        )
        o.pine(end + 12 * zx, y - 4 * zx, 22 * zx, p.pine)
      }
      if (j === 0 && side === -1 && buildings > 0) {
        let sx = W * (skinny ? 0.851 : 0.843),
          sy = bank[Math.round((((1 - sx / W) * W) / span) * 127)][1] + 4
        // A rocky spur supports the pagoda, never floating over a valley.
        let ledge = broken(sx - 61 * zoom, sy + 25, sx + 57 * zoom, sy + 18, 8, 5)
        poly([...ledge, [sx + 45 * zoom, y], [sx - 48 * zoom, y]], deep)
        if (p.inkWash) {
          ctx.save()
          ctx.translate(sx, sy + 10)
          ctx.scale(zoom * 0.418, zoom * 0.418)
          drawPlace(ctx, 'pagoda', { palette: p, seed: world.seed, season, lit: lightCount > 0 })
          ctx.restore()
        } else o.tower(sx, sy + 10, 0.84 * zoom, world.repos.length > 9 ? 5 : 3, lightCount > 0)
        built++
        for (let m = 0; m < 9; m++)
          o.pine(
            sx + (m % 2 ? 1 : -1) * r(21, 52) * zoom,
            sy + r(12, 25),
            r(14, 41) * zoom,
            p.pine,
            true,
          )
      }
      const batch = Math.min(buildings - built, side === 1 ? 5 : 6)
      if (batch > 0) {
        const s = Math.min(0.77, (span * 0.52) / (batch * 29)) * (j === 0 ? 0.74 : 1)
        const m = 66,
          x = bank[m][0],
          v = bank[m][1]
        const ledge = broken(x - 17 * s * batch, v, x + 17 * s * batch, v, 3, 5)
        const edgeA = broken(x - 31 * s * batch, y, x - 17 * s * batch, v, 3 + zoom * 3, 5)
        const edgeB = broken(x + 17 * s * batch, v, x + 30 * s * batch, y, 3 + zoom * 3, 5)
        const wedge = [...edgeA, ...ledge, ...edgeB].map(([u, z]) => [u, Math.min(z, y)])
        poly(wedge, gradient(v, y - v || 1, [deep, mix(deep, p.pine, 0.28), p.green]))
        path(wedge, p.gold, 0.83, 0.82)
        for (let k = 0; k < 140; k++) {
          const [sx, sy] = pick(wedge),
            yy = r(sy, y)
          if (k % 8 === 0 && sx < x - 16 * s * batch) o.pine(sx, sy, r(4, 18) * zoom, p.pine)
          else
            line(
              sx,
              yy,
              sx - side * r(1, 6),
              Math.min(y, yy + r(1, 7)),
              pick([p.ink, p.deep, p.gold, p.mist]),
              r(0.45, 1.14),
              r(0.1, 0.44),
            )
        }
        for (let k = 0; k < 19; k++) o.foliage(x + r(-17, 17) * s * batch, v + r(3, 10), r(2, 10), false)
        o.village(x, v + 1, s, batch, Math.max(0, lightCount - built))
        built += batch
      }
      for (let n = 0; n < 320; n++) {
        const [ax, ay] = pick(bank),
          sy = r(ay, y),
          c = pick([p.pine, p.green, p.ochre, p.deep])
        line(ax, sy, ax + side * r(1, 11), Math.min(y, sy + r(1, 9)), c, r(0.6, 2), r(0.08, 0.45))
      }
      for (let j = 0; j < 14; j++) {
        let [x, v] = pick(bank)
        o.foliage(x, v - 2, r(2, 9), season === 0 || season === 2)
      }
      for (let i = 0; i < 120; i++) {
        let x = offset + side * rand() * span,
          v = y + r(3, 17)
        line(x, v, x + side * r(3, 42), v, p.ink, r(0.4, 1.6), r(0.1, 0.42))
      }
      span *= r(0.58, 0.76)
    }
  }
  if (p.inkWash) return inkBanks(ctx, p, g, world, season)
  // Raised foreground with a flowering tree and old pine on opposite banks.
  for (const sign of [1, -1]) {
    const from = sign > 0 ? 0 : W,
      to = from + sign * W * (sign > 0 ? 0.32 : 0.345),
      high = H * (sign > 0 ? 0.771 : 0.712)
    let ground = broken(from, high, to, H * 1.047, 19 * zoom, 7)
    poly([...ground, [from, H * 1.1]], gradient(high, H - high, [p.green, p.pine, p.deep]))
    path(ground, p.gold, 2)
    for (let i = 0; i < 55; i++) {
      let [x, y] = pick(ground)
      if (i % 3 === 0) o.pine(x, y + 7, zoom * r(14, 55), p.pine, true)
      else o.foliage(x, y, r(5, 27), season === 2 && i % 2)
    }
    let h = Math.min(H * 0.235, W * 0.257)
    if (sign === 1) {
      o.tree(W * 0.014, H * 0.817, h * 1.06, sign, season === 0 || season === 2)
      o.tree(-W * 0.015, H * 0.78, h * 0.82, sign, season === 0 || season === 2)
    } else {
      o.tree(W * 1.026, H * 0.825, h * 1.02, sign, season === 2)
      o.pine(W * 0.947, H * 0.814, h * 0.75, p.ink, true)
      o.pine(W * 0.976, H * 0.785, h * 1.18, p.pine, true)
    }
  }
}
function paintLake(b, p, g, canvas) {
  const { W, H, lake, sun } = g
  const { ctx, r, rand, rect, poly, dot, pick, line, gradient, glow } = b
  rect(
    0,
    lake,
    W,
    H - lake,
    gradient(lake, H - lake, [
      p.mist,
      mix(p.water, p.mist, 0.46),
      p.water,
      p.inkWash ? mix(p.water, p.deep, 0.42) : p.deep,
    ]),
  )
  ctx.save()
  ctx.translate(0, lake * 1.39)
  ctx.scale(1, -0.39)
  ctx.globalAlpha = p.inkWash ? 0.159 : 0.33
  const end = Math.floor((canvas.height * lake) / H)
  if (p.inkWash) {
    const quiet = Math.min(lake, sun.y + sun.r * 1.05)
    const start = Math.floor((canvas.height * quiet) / H)
    ctx.drawImage(canvas, 0, start, canvas.width, end - start, 0, quiet, W, lake - quiet)
  } else ctx.drawImage(canvas, 0, 0, canvas.width, end, 0, 0, W, lake)
  ctx.restore()
  const cx = sun.x
  glow(cx, lake + 0.094 * H, sun.r * 1.86, H * 0.223, p.sun2, p.inkWash ? 0.085 : 0.3)
  for (let j = 0; j < (p.inkWash ? 630 : 2450); j++) {
    const t = rand() ** 1.52,
      y = lake + t * (H - lake),
      x = r(-62, W)
    const c =
      Math.abs(x - cx) < rand() * sun.r * (0.53 + t * 1.44)
        ? pick([p.sun2, p.light, p.gold])
        : pick([p.mist, p.haze, p.pine, p.paper, p.water])
    line(x, y, x + r(1, 18 + t * 55), y, c, r(0.42, 1 + t * 1.8), r(0.08, 0.44))
  }
  for (let j = 0; j < (p.inkWash ? 102 : 320); j++) {
    let t = rand(),
      w = r(3, 24) * (0.5 + t),
      x = cx + (rand() + rand() - 1) * sun.r * (t + 1.15),
      y = lake + H * 0.23 * t
    line(x - w, y, x + w, y, pick([p.sun2, p.mist, p.light]), r(0.56, 2.13), r(0.16, 0.84))
  }
}
export function paintBase(canvas, world, settings, geometry) {
  const { season, hour } = settings
  const g = geometry || layout(world, canvas.width / canvas.height)
  const { W, H, lake, sun } = g
  // Tens of thousands of tiny paths draw faster with a CPU backing store,
  // especially when a headless browser emulates a GPU. Only the final bitmap moves.
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  ctx.save()
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const p = palette(season, hour, settings.style, world)
  const b = brushes(ctx, world.seed ^ 992)
  const o = objects(b, p, season)
  paintHeavens(b, p, g, world)
  if (p.inkWash && hasInk('crags') && hasInk('mists') && hasInk('banks') && hasInk('groves')) {
    brushPanorama(ctx, world, p, g)
    paintLake(b, p, g, canvas)
    riverBanks(ctx, p, g, world)
    b.texture(W, H, 0.71)
    ctx.restore()
    return g
  }
  background(b, p, W, H, lake, sun.x / W)
  const ordered = [...g.peaks].sort((a, b) => b.depth - a.depth || a.size - b.size)
  const density = ordered.length
  let wash = -1
  for (const q of ordered) {
    let cliff = brushes(ctx, world.seed + q.i * 927 + 42)
    if (wash !== -1 && q.depth !== wash) mist(b, p, W, H, lake - 0.21 * H, 0.27, H * 0.272)
    rock(
      cliff,
      p,
      objects(cliff, p, season),
      q,
      lake,
      q.span,
      q.style,
      q.depth,
      season === 3,
      density < 17 || q.depth < 0.36 || q.i === world.maxIndex,
    )
    wash = q.depth
  }
  mist(b, p, W, H, lake - H * 0.021, 0.92, H * 0.146)
  // A reserve of untouched silk for the inscription.
  b.glow(0.047 * W, 0.348 * H, 0.174 * W, 0.374 * H, p.paper, 0.95)
  b.glow(0.068 * W, 0.388 * H, 0.112 * W, 0.244 * H, p.paper, 0.85)
  for (const { x, y, bottom, width: w } of g.falls) {
    b.poly(
      [
        [x - w, y],
        [x + w, y],
        [x + w * 0.83, bottom],
        [x - w * 0.98, bottom],
      ],
      b.gradient(y, bottom - y, [p.mist + '00', p.light, p.mist + '00']),
      0.79,
    )
    b.glow(x, bottom, w * 10, 15, p.mist, 0.96)
  }
  paintLake(b, p, g, canvas)
  shore(b, p, o, g, world, season)
  b.texture(W, H, 0.78)
  ctx.restore()
  return g
}
