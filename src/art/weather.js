import { brushes } from './brush.js'
import { clamp } from '../world.js'
import { mix } from './palette.js'

const wrap = (v, n) => ((v % n) + n) % n
const tau = 2 * Math.PI

function drizzle(b, p, g, t, move, low) {
  const { W, H, lake } = g,
    strong = p.weather === 'shower'
  const n = Math.round((low ? 0.53 : 1) * (strong ? 248 : 152))
  const ink = mix(p.ink, p.mist, 0.35)
  for (let i = 0; i < n; i++) {
    const scale = b.r(0.55, 1.31)
    const speed = (strong ? 530 : 309) * scale
    const x = wrap(b.rand() * (W + 62) - speed * t * 0.259 - move * scale * 0.55, W + 62) - 31
    const y = wrap(b.rand() * (H + 50) + speed * t, H + 50) - 25
    const h = scale * (strong ? 21 : 13)
    b.line(
      x,
      y,
      x - h * 0.259,
      y + h,
      i % 4 === 0 ? p.light : ink,
      0.44 + scale * 0.42,
      b.r(0.075, 0.255),
    )
  }
  const c = b.ctx
  c.save()
  for (let i = 0; i < (strong ? 32 : 21); i++) {
    const progress = wrap(b.rand() + t * b.r(0.6, 1.37), 1)
    const x = wrap(b.rand() * W - move * 0.64, W)
    const y = lake + (H - lake) * b.r(0.048, 0.75)
    const r = 0.5 + progress * b.r(5, 20)
    c.beginPath()
    c.ellipse(x, y, r, r * 0.14, 0, 0, tau)
    c.strokeStyle = i % 2 ? ink : p.light
    c.globalAlpha = 0.46 * (1 - progress)
    c.lineWidth = b.r(0.38, 1.19)
    c.stroke()
  }
  c.restore()
}

// Petals and leaves curl, snow drifts, rain touches the water in short expanding rings.
export function monthWeather(ctx, p, g, settings, t, world, move = 0) {
  const b = brushes(ctx, world.seed ^ 325180)
  const low = settings.quality === 'low'
  if (p.rain) {
    drizzle(b, p, g, t, move, low)
    return
  }
  const { W, H, lake } = g
  const mode = p.weather
  const n = [0, 137, 36, 54, 0, 43, 0, 32, 28, 23, 47, 17, 169][p.month]
  const snow = mode === 'snow' || mode === 'powder'
  const flutter = mode === 'leaves' || mode === 'blossom' || mode === 'raceme'
  const rate = (low ? 0.71 : 1) * (world.scene.strength * 0.26 + 0.87)
  for (let i = 0; i < n * rate; i++) {
    const phase = b.rand() * tau,
      depth = b.r(0.46, 1.45)
    const dir = world.scene.wind
    const v = (snow ? 19 : flutter ? 32 : 13) * depth
    const dx = (snow ? 12 : flutter ? 24 : 15) * depth * t
    const x =
      wrap(b.rand() * W + dir * (dx + 18 * Math.sin(t * 0.79 + phase)) - 0.73 * move * depth, W + 40) -
      20
    const y = wrap(b.rand() * H + v * t + 14 * Math.sin(t * 0.89 + phase), H + 32) - 16
    const flick = Math.sin(t * 1.35 + phase)
    const size = depth * (g.skinny ? 1.17 : 1)
    if (snow) {
      b.dot(x, y, size * (mode === 'snow' ? 1.94 : 1.45), p.light, 0.49 + 0.24 * depth)
      if (depth > 1.26) b.glow(x, y, 4.4, 4.4, p.light, 0.43)
    } else if (mode === 'fireflies' || mode === 'breeze') {
      const h = lake + H * (0.13 * Math.sin(phase * 14) + 0.036) + Math.sin(t + phase) * 11
      const opacity = clamp(0.48 + 0.42 * flick)
      b.glow(x, h, 6 * size, 6 * size, p.night > 0.32 ? '#ffda77' : p.light, opacity)
      b.dot(x, h, size * 1.28, '#fff1af', opacity)
    } else if (mode === 'down' || mode === 'geese') {
      b.oval(x, y, size * 3, size * 0.74, t * 0.71 + phase, i % 4 ? p.light : p.warm, 0.58)
    } else {
      const angle = t * 1.19 + phase,
        color = i % 4 ? p.bloom : p.shadow
      const width = (mode === 'leaves' ? 4.43 : 3.3) * size
      const h = size * (0.59 + Math.abs(flick) * 1.12)
      b.oval(x, y, width, h, angle, color, 0.49 + 0.12 * size)
      if (mode === 'leaves' && size > 0.92) {
        for (const side of [-1, 1])
          b.oval(x, y, width * 0.69, h * 0.72, angle + side * 0.86, color, 0.68)
        b.line(
          x,
          y,
          x - width * 1.54 * Math.cos(angle),
          y - width * 1.54 * Math.sin(angle),
          color,
          0.66,
          0.75,
        )
      }
    }
  }
}
