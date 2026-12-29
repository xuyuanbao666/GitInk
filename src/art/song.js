import { composeRidges, composeBanks } from './river-scene.js'
import { hasInk, press } from './impressions.js'
import { random, clamp } from '../world.js'
import { mix } from './palette.js'
import { brushes } from './brush.js'

export const summits = ['needle', 'wall', 'curling', 'twins', 'crown', 'hill']

// Cast the reserves in negative space. The red does not fill a perfect disc —
// edges pick up paper grain, and the last pass dissolves in the morning cloud.
export function cinnabar(b, p, x, y, r) {
  const { ctx, glow, dot, r: range, rand, gradient, poly } = b
  const warm = p.night < 0.46
  glow(x, y, r * 3.75, r * 3.05, warm ? '#f4c39e' : '#f5f6e9', warm ? 0.18 : 0.27)
  glow(x, y, r * 1.42, r * 1.37, warm ? p.haze : '#f5fcff', 0.43)
  ctx.save()
  ctx.beginPath()
  for (let j = 0; j <= 243; j++) {
    let a = (j / 243) * Math.PI * 2,
      u = r * (1 + range(-0.006, 0.005) + 0.003 * Math.sin(a * 8))
    ctx[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * u, y + Math.sin(a) * u)
  }
  ctx.closePath()
  ctx.clip()
  ctx.fillStyle = gradient(y - r, 2 * r, [p.sun, mix(p.sun, p.sun2, 0.19), p.sun2])
  ctx.fillRect(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4)
  for (let j = 0; j < 90; j++) {
    let u = x + range(-1, 1) * r,
      v = y + range(-1, 1) * r
    let s = range(0.07, 0.42) * r
    glow(u, v, s, s, warm ? (rand() > 0.54 ? '#962510' : '#fff9eb') : p.water, range(0.025, 0.11))
  }
  for (let j = 0; j < 620; j++) {
    let a = rand() * 6.28,
      k = Math.sqrt(rand()) * r
    dot(
      x + Math.cos(a) * k,
      y + Math.sin(a) * k,
      range(0.16, 1.27),
      rand() > 0.47 ? p.paper : p.ink,
      range(0.02, 0.12),
    )
  }
  ctx.restore()
  const gleam = warm ? p.paper : p.haze
  for (let i = 0; i < 6; i++) {
    const u = x + r * range(-0.88, 0.88),
      v = y + r * range(0.32, 1.15),
      len = r * range(0.8, 2.2)
    glow(u, v, len, range(0.04, 0.13) * r, gleam, range(0.18, 0.62))
  }
}

// Water, rather than a decorative frame, separates a near cliff from the next plane.
export function breathingRoom(b, p, W, H, y, seed, amount = 1) {
  const rng = random(seed)
  for (let i = 0; i < 19; i++) {
    const a = rng(),
      x = a * W,
      v = y + H * (rng() - 0.5) * 0.174
    const width = W * (0.079 + 0.234 * rng())
    b.glow(x, v, width, H * (0.015 + 0.058 * rng()), p.mist, (0.21 + 0.31 * rng()) * amount)
  }
}
export function brushPanorama(ctx, world, p, g) {
  if (world.scene) return composeRidges(ctx, world, p, g)
  const { W, H, lake, skinny } = g,
    b = brushes(ctx, world.seed ^ 7393)
  const width = Math.max(W * 1.06, H * 0.94)
  const height = H * (skinny ? 0.236 : 0.352)
  press(ctx, 'far', W * 0.49, lake - H * 0.125, width, height, 0.35)
  press(ctx, 'far', W * 0.41, lake - H * 0.065, width * 1.34, height * 0.86, 0.19, true)
  breathingRoom(b, p, W, H, lake - H * 0.131, world.seed, 0.55)
  const n = world.empty ? 0 : g.peaks.length
  if (!n) {
    press(ctx, 'rain', W * 0.54, lake + 2, width * 0.99, H * 0.201, 0.41, true)
    return
  }
  const order = [...g.peaks].sort((a, c) => c.depth - a.depth || a.size - c.size)
  const crowded = clamp((n - 10) / 28)
  let row = -1
  for (const q of order) {
    if (row !== -1 && q.depth !== row) {
      const m = H * 0.37,
        y = lake - H * 0.28
      b.rect(0, y, W, m, b.gradient(y, m, [p.mist + '00', p.mist + '59', p.mist + '86', p.mist + '00']))
    }
    const i = q.i,
      rng = random(world.seed + i * 18717 + 7)
    const slot =
      i === world.maxIndex
        ? [0, 2, 4][(world.seed + 1) % 3]
        : hasInk('valleys')
          ? (world.seed + i * 5 + Math.floor(i / 7)) % 6
          : [0, 2, 4][(world.seed + i) % 3]
    const h = (lake - q.y) * (slot % 2 ? 1.15 : 1.057)
    const w = Math.min(
      q.span * 1.96,
      h * ((slot % 2 ? 0.849 : 0.72) + 0.154 * rng()) * (1 - 0.22 * crowded),
    )
    const ink =
      (i === world.maxIndex ? 0.94 : 0.52 + 0.31 * rng()) * (1 - 0.48 * q.depth) * (1 - 0.21 * crowded)
    const color = p.season === 3 ? 0.88 : 1
    const flip = i % 2 === 1
    // Change the ridge family as well as its scale and depth. The anchor at q.x,q.y
    // is always the selected week's summit, including sparse and very busy years.
    if (!crowded && h > H * 0.178) {
      press(
        ctx,
        summits[(slot + 2) % 6],
        q.x + (flip ? 1 : -1) * w * 0.27,
        q.y + h * 0.28,
        w * 0.74,
        h * 0.72,
        ink * 0.41,
        !flip,
      )
    }
    press(ctx, summits[slot], q.x, q.y, w, h, ink * color, flip)
    row = q.depth
  }
  breathingRoom(b, p, W, H, lake - H * 0.064, world.seed ^ 10, 0.91)
  press(ctx, 'rain', W * 0.46, lake + H * 0.025, width, H * (skinny ? 0.109 : 0.166), 0.35)
  const soft = b.gradient(lake - H * 0.088, H * 0.1, [p.mist + '00', p.mist + '85', p.mist + 'f2'])
  b.rect(0, lake - H * 0.088, W, H * 0.1, soft)
  b.glow(W * 0.067, H * 0.33, 0.145 * W, 0.28 * H, p.paper, 0.97)
  if (skinny) {
    b.glow(W * 0.103, H * 0.29, 0.152 * W, 0.181 * H, p.paper, 0.99)
    b.glow(W * 0.118, H * 0.316, 0.128 * W, 0.12 * H, p.paper, 0.92)
  }
}

export function riverBanks(ctx, p, g, world) {
  if (world.scene) return composeBanks(ctx, p, g, world)
  const { W, H, lake, skinny } = g
  const b = brushes(ctx, world.seed ^ 9622)
  const n = p.night
  const z = Math.min(W / 1440, H / 810)
  if (hasInk('banks') && !world.empty && (world.cover || world.repos.length)) {
    const width = Math.min(W * 0.41, H * 0.61),
      x = W * (skinny ? 0.866 : 0.817)
    const size = width / 760
    const kind = world.cover || world.repos.length > 3 ? 'gate' : 'temple'
    const y = lake + 0.024 * H
    b.glow(x, y - 0.104 * H, 0.232 * W, H * 0.143, p.mist, 0.73)
    press(ctx, kind, x, y, width, 0, 0.94)
    // A reflection is an impression too. Allow it to break up immediately.
    ctx.save()
    ctx.translate(x, y + 2)
    ctx.scale(1, -0.28)
    press(ctx, kind, 0, 0, width, 0, 0.137)
    ctx.restore()
    if (n > 0.15 && kind === 'gate')
      for (let j = 0; j < 6; j++) {
        let Y = y - size * (159 + j * 37)
        b.glow(x, Y, 39 * size, 21 * size, '#ffbd73', 0.43 * n)
        for (let k = -2; k <= 2; k++)
          b.rect(x + size * (k * 9 - 2), Y - 3 * size, size * 4, size * 8, '#ffda91', n * 0.72)
      }
    if (world.cover || world.repos.length > 7)
      press(ctx, 'village', W * 0.158, lake - H * 0.013, width * 0.56, 0, 0.43, true)
    if (world.repos.length > 12)
      press(ctx, 'pavilion', W * 0.044, lake + H * 0.036, width * 0.39, 0, 0.83)
    for (let i = 0; i < 46; i++) {
      const x = b.r(0.66, 0.99) * W
      const Y = y + b.r(4, 19) * z
      b.line(x, Y, x + b.r(12, 62) * z, Y, p.ink, b.r(0.46, 0.98), b.r(0.07, 0.42))
    }
  }
  if (hasInk('groves')) {
    let w = Math.min(W * 0.268, H * 0.405)
    const left = p.season === 0 || p.season === 3 ? 'plum' : 'bamboo'
    const y = H * (skinny ? 0.787 : 0.865)
    press(ctx, 'reed', W * 0.059, y, w * 0.72, 0, 0.76)
    press(ctx, left, -w * 0.035, y, w * (skinny ? 1.15 : 1), 0, 1, left === 'plum')
    if (left === 'plum' && p.season === 0) {
      const width = w * (skinny ? 1.15 : 1)
      const centers = [
        [1020, 139],
        [1162, 236],
        [1092, 233],
        [955, 212],
        [925, 224],
        [813, 206],
        [753, 279],
        [694, 319],
        [761, 335],
        [1012, 89],
      ]
      for (const [a, c] of centers) {
        const k = width / 621
        const u = -w * 0.035 + (1165 - a) * k,
          v = y + (c - 517) * k
        const radius = b.r(7, 13) * k
        for (let i = 0; i < 5; i++) {
          const angle = i * 1.257
          b.oval(
            u + Math.cos(angle) * radius * 0.68,
            v + Math.sin(angle) * radius * 0.68,
            radius * 0.72,
            radius * 0.6,
            angle,
            '#ad2e20',
            b.r(0.4, 0.84),
          )
        }
        b.dot(u, v, radius * 0.22, '#e8ab67', 0.94)
      }
    }
    const off = H * (skinny ? 0.801 : 0.905)
    press(ctx, 'pine', W + w * 0.058, off, w * 0.893, 0, 1, true)
    press(ctx, 'reed', W * 0.934, off + H * 0.037, w * 0.84, 0, 0.99, true)
    const r = b.rand
    for (let i = 0; i < 140; i++) {
      const left = i % 2 === 0
      const ux = (left ? 0 : W) + (left ? 1 : -1) * r() ** 1.34 * w * 0.67
      const uy = (left ? y : off + H * 0.033) + (r() - 0.5) * H * 0.046
      b.line(
        ux,
        uy,
        ux + (left ? 1 : -1) * r() * w * 0.115,
        uy + r() * 0.94,
        p.ink,
        b.r(0.26, 1.2),
        b.r(0.13, 0.58),
      )
    }
  }
}
