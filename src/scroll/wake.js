import { drawRider } from './rider.js'
import { brushes } from '../art/brush.js'
import { clamp } from '../world.js'

// A pair of tapered ribbons follow the actual height history, including dives and reversals.
function vapor(b, pose, p, t, state, calm) {
  const { ctx, rand, r, line, dot, glow } = b
  const { x, y, s, dir, rad, H } = pose
  const { boost, trail } = state
  const endX = x - 122 * s * dir * Math.cos(rad),
    endY = y - 122 * s * Math.sin(rad)
  const length = (378 + boost * 330) * s
  const samples = []
  const fade = clamp(state.age * 1.7 + 0.11)
  for (let j = 0; j <= 56; j++) {
    let f = j / 56
    const k = trail.length - 1 - Math.min(f * 1.42, trail.length / 42) * 42
    const a = trail[Math.max(0, Math.floor(k))],
      d = trail[Math.max(0, Math.ceil(k))]
    const next = a && d ? a.y + (d.y - a.y) * (k - Math.floor(k)) : state.y
    const px = endX - dir * length * f
    const py =
      endY +
      (next - state.y) * H * 0.8 +
      (1 - Math.exp(-6 * f)) * s * (6 + Math.sin(t * 3.1 - f * 8) * 12) -
      Math.sin(rad) * s * 55 * f
    samples.push([px, py])
  }
  ctx.save()
  for (let layer = 0; layer < 6; layer++) {
    let aa = [],
      bb = []
    for (let j = 0; j < samples.length; j++) {
      const [px, py] = samples[j],
        f = j / 56
      const width = [22, 9, 3, 1.4, 1.1, 0.84][layer] * Math.pow(1 - f, 1.2) * s * (1 + boost * 0.57)
      const ripple = Math.sin(12 * f - t * 3.3 + layer * 1.7) * (4 + f * 12) * Math.sin(Math.PI * f) * s
      const cy = py + ripple * (layer >= 3 ? 2 : 1)
      aa.push([px, cy - width])
      bb.unshift([px, cy + width])
    }
    let color = [p.blade, p.inkWash ? p.wet : '#57c8bd', p.shine, '#fff6c9', p.blade, p.gold][layer]
    const grad = ctx.createLinearGradient(endX, endY, endX - length * dir, endY)
    grad.addColorStop(0, color)
    grad.addColorStop(0.54, color + 'aa')
    grad.addColorStop(1, color + '00')
    b.poly([...aa, ...bb], grad, [0.17, 0.51, 0.94, 0.99, 0.89, 0.98][layer] * fade)
  }
  if (p.inkWash) {
    const charcoal = p.night > 0.58 ? p.light : p.ink
    for (let strand = 0; strand < 18; strand++) {
      let u = r(-1, 1),
        flow = t * (0.54 + strand * 0.008),
        size = r(0.25, 1.5)
      const extent = 12 + Math.floor(rand() * 43)
      ctx.globalAlpha = (0.13 + 0.3 * rand()) * fade
      ctx.lineWidth = size
      const ramp = ctx.createLinearGradient(endX, endY, endX - length * dir * 0.72, endY)
      ramp.addColorStop(0, charcoal)
      ramp.addColorStop(0.86, charcoal + '45')
      ramp.addColorStop(1, charcoal + '00')
      ctx.strokeStyle = ramp
      ctx.beginPath()
      for (let j = 0; j < extent; j++) {
        const [x, y] = samples[j]
        const z = j / 56
        ctx[j === 0 || rand() < 0.078 ? 'moveTo' : 'lineTo'](
          x,
          y + s * (u * (5 + z * 32) + 2.7 * Math.sin(u * 9 + z * 27 + flow) + r(-0.68, 0.68)),
        )
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  glow(endX, endY, 81 * s, 17 * s, p.inkWash ? p.shine : '#a6fff1', 0.76)
  for (let i = 0; i < (calm ? 14 : 62); i++) {
    const f = (rand() + t * r(0.27, 0.77)) % 1
    const [px, py] = samples[Math.floor(f * 56)]
    const v = py + r(-56, 56) * s * f
    const alpha = fade * (1 - f) * 0.82
    const color = i % 4 === 0 ? p.blade : p.shine
    const radius = r(0.35, 2.33) * s
    dot(px, v, radius, color, alpha)
    if (i % 5 === 0) glow(px, v, radius * 6, radius * 6, color, alpha)
    if (i % 7 === 0) line(px - radius * 6 * dir, v, px + radius * 6 * dir, v, color, 0.91, alpha)
  }
  ctx.restore()
}

export function traveler(ctx, g, world, settings, state, t) {
  const { W, H, z, p } = g
  const { boost, dir } = state
  const calm = settings.reducedMotion
  const s =
    z *
    (g.skinny ? 0.914 : p.inkWash ? 0.79 : 0.945) *
    (1 - 0.064 * boost) *
    (calm ? 1 : 1 - 0.068 * Math.sin(state.turn * Math.PI))
  const x = clamp(state.anchor * W + (g.skinny ? dir * 0.068 * W : 0), 214 * s + 5, W - 214 * s - 5)
  const heightRatio = g.skinny ? 0.404 + (state.y - 0.333) * 0.644 : state.y
  const y = clamp(heightRatio * H + (calm ? 0 : Math.sin(t * 2.28) * 5.2), 236 * s + 12, H - 69 * s - 5)
  const rad = -state.climb * 0.157 + 0.014 * Math.cos(t * 1.86) - boost * 0.03
  const b = brushes(ctx, world.seed ^ 545)
  b.glow(x, y - 97 * s, 251 * s, 167 * s, p.cloud, p.night > 0.5 ? 0.16 : 0.49)
  vapor(b, { x, y, s, dir, rad, H: H * (g.skinny ? 0.644 : 1) }, p, t, state, calm)
  // Foamy rings spring up beneath the blade when the pilot skims the river.
  const skim = clamp((state.y - 0.61) / 0.135)
  if (skim > 0) {
    for (let i = 0; i < 31; i++) {
      const f = (b.rand() + t * b.r(0.6, 1.2)) % 1
      const u = x + s * dir * (104 - f * 417)
      const v = Math.max(g.lake + 6, y + 16) + b.r(-18, 22) * f
      b.line(u, v, u + dir * (18 + f * 75), v, p.shine, b.r(0.76, 2.1), skim * (1 - f) * 0.87)
      b.dot(u, v - 86 * f * (1 - f) * b.rand(), b.r(0.77, 2.3), p.cloud, skim * (1 - f))
    }
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(dir * s, s)
  ctx.rotate(rad)
  drawRider(ctx, {
    time: t,
    ink: p.inkWash,
    boost,
    climb: state.climb,
    night: p.night,
    reducedMotion: calm,
  })
  ctx.restore()
  return { x, y, s }
}
