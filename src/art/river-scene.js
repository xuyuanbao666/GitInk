import { clamp, random } from '../world.js'
import { hasInk, press } from './impressions.js'
import { brushes } from './brush.js'
import { mix } from './palette.js'

const silhouettes = ['needle', 'curling', 'crown', 'wall', 'hill', 'twins']
function stroke(ctx, kind, x, top, width, height, opacity, flip) {
  const lift = kind === 'woods' ? 1.26 : 1.11
  return press(ctx, kind, x, top, width, height * lift, opacity, flip)
}
function familiar(kind) {
  return kind === 'pinnacle' || !hasInk('ranges') ? 'crown' : kind
}

// A pale, continuous back ridge. No selectable peak is created for an idle week.
function horizon(ctx, p, g, world, b) {
  const { W, H, lake, skinny } = g,
    s = world.scene
  const r = random(world.seed ^ 1916)
  const left = s.bank === 1
  const high = p.range === 'alpine'
  const n = world.empty ? 0 : world.peaks.length
  const span = Math.max(W * 1.1, H * 0.98)
  press(
    ctx,
    'far',
    W * (0.39 + 0.22 * r()),
    lake - H * (0.085 + 0.061 * s.opening),
    span,
    H * (skinny ? 0.24 : 0.351),
    0.22,
    left,
  )
  press(ctx, 'rain', W * (0.462 + 0.09 * r()), lake - H * 0.025, span * 1.39, H * 0.3, 0.28, !left)
  if (hasInk('ranges')) {
    const x = W * (left ? 0.785 : 0.29)
    const h = H * (0.209 + 0.125 * r() + (high ? 0.085 : 0))
    const width = Math.min(W * 0.97, h * (skinny ? 1.36 : 2.38))
    const kind = p.range === 'pinnacle' ? (s.family === 'cascade' ? 'woods' : s.family) : p.range
    stroke(
      ctx,
      familiar(kind),
      x,
      lake - h - H * 0.033,
      width,
      h,
      world.empty ? 0.34 : n > 18 ? 0.22 : 0.43,
      !left,
    )
    if (n < 10) {
      const y = H * (0.156 + 0.095 * r())
      stroke(
        ctx,
        high ? 'alpine' : s.mist > 0.59 ? 'woods' : 'karst',
        W * (left ? 0.21 : 0.82),
        lake - y - H * 0.044,
        y * 2.12,
        y,
        world.empty ? 0.21 : 0.28,
        left,
      )
    }
  }
  // A long break opens up the mist on the side opposite the concentrated activity.
  const opening = clamp(0.5 + s.bend * 1.26, 0.21, 0.81)
  b.glow(W * opening, lake - H * 0.16, W * (0.14 + s.gap * 0.24), H * 0.17, p.mist, 0.58)
}

function choice(w, q, p) {
  const primary = q.i === w.maxIndex
  const day = w.peaks[q.i]
  const s = w.scene
  if (hasInk('ranges') && primary) {
    if (p.range === 'alpine') return 'alpine'
    if (day.streak >= 3 && (s.landform === 'cascade' || p.month === 6)) return 'cascade'
    if (p.range === 'karst' && q.weight > 0.45) return 'karst'
    if (p.range === 'woods' && day.days >= 4 && q.outline > 0.4) return 'woods'
    if (q.outline > 0.61) return familiar(s.family === 'cascade' ? 'pinnacle' : s.family)
  }
  if (hasInk('ranges') && q.outline > 0.74 && s.family !== 'pinnacle') {
    if (day.streak > 3 && s.family === 'cascade') return 'cascade'
    if (p.range === 'alpine' && q.outline > 0.87) return 'alpine'
    return q.weight > 0.66 ? 'karst' : 'woods'
  }
  const span = hasInk('valleys') ? 6 : 3
  return silhouettes[(q.style + day.days + (q.weight > 0.6 ? 1 : 0)) % span]
}

export function composeRidges(ctx, world, p, g) {
  const { W, H, lake, skinny } = g,
    s = world.scene
  const b = brushes(ctx, world.seed ^ 91472)
  horizon(ctx, p, g, world, b)
  const peaks = world.empty ? [] : [...g.peaks].sort((a, z) => z.depth - a.depth || a.size - z.size)
  let row = -1
  for (const q of peaks) {
    if (row !== -1 && row !== q.depth) {
      const veil = 0.29 + 0.24 * s.mist
      b.rect(
        0,
        lake - H * 0.53,
        W,
        H * 0.54,
        b.gradient(lake - H * 0.53, H * 0.54, [p.mist + '00', p.mist + '6a', p.mist + 'd4']),
        veil,
      )
    }
    const primary = q.i === world.maxIndex
    const kind = choice(world, q, p)
    const wide = ['woods', 'alpine', 'cascade', 'karst'].includes(kind)
    const h = lake - q.y
    const width = wide
      ? Math.min(
          h * (kind === 'woods' ? 2.04 : 1.63),
          W * (skinny ? 0.82 : 0.59),
          q.span * (primary ? 4.6 : 2.55),
        )
      : Math.min(q.span * 2.08, h * (0.68 + 0.28 * q.outline + 0.19 * (1 - q.weight)))
    const tone =
      (primary ? 0.98 : 0.51 + 0.27 * q.outline) *
      (1 - 0.61 * q.depth) *
      (primary ? 1 : 1 - 0.26 * q.crowded) *
      (p.weather === 'snow' ? 0.85 : 1)
    if (peaks.length < 11 && !wide && h > H * 0.197) {
      const kind2 = silhouettes[(q.style + 2) % (hasInk('valleys') ? 6 : 3)]
      const sign = q.flip ? -1 : 1
      const sh = h * (0.59 + 0.24 * q.weight)
      stroke(ctx, kind2, q.x + width * 0.34 * sign, lake - sh, width * 0.8, sh, tone * 0.48, !q.flip)
    }
    if (wide && primary) b.glow(q.x, q.y + h * 0.34, width * 0.47, h * 0.49, p.mist, 0.5)
    stroke(ctx, kind, q.x, q.y, width, h, tone, q.flip)
    row = q.depth
  }
  const fog = s.mist + (p.rain ? 0.31 : 0)
  for (let i = 0; i < 21; i++) {
    const y = lake - H * b.r(0.021, 0.097 + 0.102 * fog)
    b.glow(
      b.rand() * W,
      y,
      W * b.r(0.08, 0.27),
      H * b.r(0.012, 0.044 + 0.015 * fog),
      p.mist,
      b.r(0.23, 0.57),
    )
  }
  press(
    ctx,
    'rain',
    W * (0.47 + 0.12 * s.bend),
    lake + H * 0.022,
    W * 1.19,
    H * (skinny ? 0.125 : 0.164),
    0.32,
    s.wind === 1,
  )
  const base = lake - H * (0.081 + 0.054 * fog)
  b.rect(
    0,
    base,
    W,
    lake - base + 1,
    b.gradient(base, lake - base, [p.mist + '00', p.mist + '7a', p.mist + 'fa']),
  )
  // Leave the inscription a clear strip of silk.
  b.glow(0.057 * W, 0.33 * H, skinny ? 0.241 * W : 0.159 * W, 0.284 * H, p.paper, 0.93)
  b.glow(0.097 * W, 0.338 * H, skinny ? 0.157 * W : 0.104 * W, 0.215 * H, p.paper, 0.68)
}

function place(ctx, p, g, world, b) {
  const { W, H, lake, bankX, skinny } = g,
    s = world.scene
  const flip = bankX < 0.5
  const x = W * bankX
  const y = lake + H * (0.021 + 0.019 * s.strength)
  const width = Math.min(W * (skinny ? 0.44 : 0.338), H * 0.56) * s.bankWidth
  let kind = s.estate
  if (p.month === 4) kind = 'village'
  if (p.month === 12 && kind === 'pavilion') kind = 'temple'
  const ax = kind === 'gate' ? x : W * (flip ? bankX + 0.042 : bankX - 0.039)
  b.glow(ax, y - 0.082 * H, 0.22 * W, 0.14 * H, p.mist, 0.68)
  press(ctx, kind, ax, y, width, 0, 0.91, flip)
  ctx.save()
  ctx.translate(ax, y + 1)
  ctx.scale(1, -0.32)
  press(ctx, kind, 0, 0, width, 0, 0.162, flip)
  ctx.restore()
  if (p.night > 0.12 && kind === 'gate') {
    const scale = width / 760
    for (let j = 0; j < 6; j++) {
      const v = y - scale * (159 + j * 37)
      b.glow(ax, v, scale * 41, scale * 21, '#f9b960', 0.57 * p.night)
      for (let k = -2; k <= 2; k++)
        b.rect(ax + scale * (k * 9 - 2), v - 2 * scale, scale * 4, scale * 6, '#ffd894', 0.93 * p.night)
    }
  }
  if (world.repos.length > 0) {
    const villages = Math.min(2, Math.ceil(world.repos.length / 16))
    for (let i = 0; i < villages; i++) {
      // Keep distant buildings clear of translucent flowers and branches.
      const distance = i === 0 ? (skinny ? 0.385 : 0.288) : skinny ? 0.125 : 0.15
      const point = flip ? 1 - distance : distance
      press(
        ctx,
        i === 0 ? 'village' : 'pavilion',
        W * point,
        lake - H * (0.028 + 0.024 * i),
        width * (0.4 + 0.1 * s.density - 0.14 * i),
        0,
        i === 0 ? 0.46 : 0.21,
        flip,
      )
    }
  }
  const dir = flip ? 1 : -1
  for (let j = 0; j < 62; j++) {
    const u = ax + b.r(-0.26, 0.53) * dir * width,
      v = y + H * b.r(0.006, 0.022)
    b.line(
      u,
      v,
      u + b.r(3, 20) * dir,
      v,
      b.rand() > 0.58 ? p.ink : p.light,
      b.r(0.47, 1.45),
      b.r(0.16, 0.46),
    )
  }
}

// A meandering, low sand bank follows the longest unbroken stretch of quiet.
function sandbar(b, p, g, world) {
  const { W, H, lake } = g,
    s = world.scene
  const side = s.bank
  const base = side === 1 ? W : 0
  const reach = (0.18 + 0.26 * s.opening) * W
  for (let k = 0; k < 3; k++) {
    const y = lake + H * (0.023 * k + 0.002)
    for (let i = 0; i < 66; i++) {
      const t = b.rand(),
        x = base - side * t * reach * (1.2 - 0.29 * k)
      const v = y + (1 - t) * H * 0.025 * Math.cos(t * 4 + s.bend * 11) + b.r(-0.002, 0.002) * H
      const ink = b.rand() > 0.31 ? p.ink : p.light
      b.line(
        x,
        v,
        x - side * b.r(5, 46),
        v - b.rand() * 0.38,
        ink,
        b.r(0.44, 2.1),
        (0.056 + 0.127 * b.rand()) * (1 - 0.6 * t),
      )
    }
  }
}

export function composeBanks(ctx, p, g, world) {
  const { W, H, lake, skinny } = g,
    s = world.scene
  const b = brushes(ctx, world.seed ^ 9622)
  sandbar(b, p, g, world)
  if (!world.empty && hasInk('banks')) place(ctx, p, g, world, b)
  const plant = p.motif,
    side = -s.bank
  const factor = plant === 'lotus' ? 1.04 : plant === 'teahouse' ? 1.02 : 1
  const w = Math.min(W * (skinny ? 0.445 : 0.356), H * 0.544) * s.treeSize * factor
  const y = lake + (H - lake) * (skinny ? 0.509 : 0.558)
  const x = side === 1 ? W : 0
  const anchor =
    plant === 'lotus' ? 0.116 : plant === 'egret' ? 0.08 : plant === 'teahouse' ? 0.105 : 0.059
  const root = x - side * w * anchor
  const opposite = side === 1 ? 0 : W
  const pale = 1 - 0.18 * p.night
  // Soft opacity behind snow and rice-paper flowers. Shadows remain translucent.
  b.glow(root, y - 0.15 * w, 0.38 * w, 0.27 * w, p.mist, 0.41)
  if (!press(ctx, plant, root, y, w, 0, pale, side === 1))
    press(
      ctx,
      p.season === 0 ? 'plum' : 'bamboo',
      root,
      y,
      w * 0.82,
      0,
      0.98,
      p.season === 0 ? side === -1 : side === 1,
    )
  const accent = p.month === 12 || p.month === 1 ? 'pine' : s.harbor % 2 ? 'reed' : 'pine'
  const z = Math.min(0.237 * W, 0.37 * H) * (0.68 + s.bankWidth * 0.27)
  const ground = lake + (H - lake) * 0.67
  if (accent === 'pine')
    press(ctx, 'pine', opposite + side * z * 0.015, ground, z * 0.87, 0, 0.79, side === -1)
  press(ctx, 'reed', opposite + side * 0.173 * z, ground + 0.015 * H, z, 0, 0.85, side === -1)
  const waterInk = mix(p.ink, p.mist, 0.29)
  for (let i = 0; i < 92; i++) {
    const v = b.rand() > 0.49
    const k = v ? ground : y
    const sign = v ? side : -side
    const a = (v ? opposite : x) + sign * b.rand() ** 1.6 * (v ? z : w) * 0.63
    const d = k + b.r(0, H * 0.026)
    b.line(a, d, a + sign * b.r(3, 29), d + b.r(-0.41, 0.69), waterInk, b.r(0.28, 0.98), b.r(0.13, 0.42))
  }
}
