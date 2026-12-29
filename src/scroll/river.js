import { brushes } from '../art/brush.js'
import { mix } from '../art/palette.js'
import { monthWeather } from '../art/weather.js'
import { drawJunk } from './lake-life.js'
import { wrap } from './journey.js'
import { clamp } from '../world.js'
const { sin, cos, PI } = Math

// Long red-crested cranes, drawn in the pose of each wing stroke.
function wing(ctx, phase, far, p) {
  const sign = far ? 1 : -1
  const tipX = -28 + sign * 5 - 7 * cos(phase),
    tipY = -30 * sin(phase - 0.63) + sign * 3
  const x = -5 + sign * 8,
    elbow = -17 * sin(phase),
    back = -17 * sin(phase - 0.33) + sign * 3
  ctx.beginPath()
  ctx.moveTo(4, 0)
  ctx.bezierCurveTo(3, elbow * 0.51, x + 10, elbow, x, elbow)
  ctx.quadraticCurveTo(-10, back, tipX, tipY)
  ctx.quadraticCurveTo(-15, back - 2, -9, back + 2)
  ctx.lineTo(-5, 1)
  ctx.closePath()
  ctx.fillStyle = far ? '#c2d7cb' : '#fff6df'
  ctx.strokeStyle = p.deep
  ctx.lineWidth = 0.73
  ctx.fill()
  ctx.stroke()
  for (let i = 0; i < 7; i++) {
    const f = i / 7,
      u = tipX + f * (x - tipX),
      v = tipY + f * (back - tipY)
    ctx.beginPath()
    ctx.moveTo(u + 4, v)
    ctx.quadraticCurveTo(u - 4, v + sin(phase) * 4, u - 7 + f * 3, v + 1.9 + f * 4)
    ctx.quadraticCurveTo(u + 1, v + 4, u + 4, v)
    ctx.fillStyle = mix(p.char, p.ink, f * 0.51)
    ctx.fill()
  }
}
function crane(b, p, x, y, z, phase) {
  const { ctx, line, oval, path, dot } = b
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(z, z)
  ctx.rotate(-0.075 + 0.05 * Math.sin(phase))
  line(-6, 0, -27, 3, p.ink, 1.1)
  line(-5, 1, -24, 4, p.char, 0.86)
  wing(ctx, phase + 0.32, true, p)
  oval(-3, 0.4, 13, 3.9, -0.045, p.char)
  oval(0, 0, 11.2, 3.55, -0.035, '#fffae6')
  path(
    [
      [8, -0.1],
      [13, -0.2],
      [18, -3],
      [25, -4],
    ],
    p.char,
    2.9,
  )
  path(
    [
      [6, -2],
      [13, -1.4],
      [18, -4],
      [25, -5],
    ],
    '#fff6cf',
    1.55,
  )
  line(25, -4, 35, -4, p.bronze, 1.33)
  dot(24, -5.4, 1.85, '#c53921')
  dot(25.3, -4, 0.75, p.char)
  wing(ctx, phase, false, p)
  ctx.restore()
}
export function birds(ctx, p, g, seed, t, progress, calm) {
  const b = brushes(ctx, seed ^ 177)
  let x0 = g.W * 0.6 + (calm ? 0 : g.W * 0.139 * sin(t * 0.29))
  let y0 = g.H * (0.264 + 0.036 * sin(t * 0.33))
  for (let i = 0; i < 8; i++) {
    const x = x0 + [-156, -77, -42, 0, 81, 44, -99, -189][i] * g.z
    const y = y0 + [-9, -45, 3, -31, 14, 51, 64, 43][i] * g.z + 8 * cos(t * 0.61 + i)
    crane(b, p, x, y, (i === 3 ? 0.64 : b.r(0.28, 0.59)) * g.z, t * 3.12 + i * 1.82)
  }
  const spread = 1.58 * g.W
  for (let k = 0; k < (p.inkWash ? 0 : 2); k++) {
    const x = wrap(0.085 * g.W - progress * 0.28 + spread * k * 0.5, spread) - 185
    for (let j = 0; j < 6; j++) {
      const px = x + j * 24 + sin(t * 0.31 + j) * 5
      const py = g.H * (0.37 - 0.14 * k) + 12 * cos(j * 0.83) + 24 * sin(0.42 * t + k) + j * 3
      b.ctx.save()
      b.ctx.translate(px, py)
      const high = -4 * sin(t * 3.8 + j)
      b.path(
        [
          [-6, high - 2],
          [-3, high * 0.75],
          [0, 0],
          [3, high * 0.75 - 1],
          [6, high - 3],
        ],
        p.night > 0.52 ? p.mist : p.ink,
        1.45,
        0.72,
      )
      b.ctx.restore()
    }
  }
}
export function cascade(b, p, falls, t, x, y, s) {
  const { ctx, line, oval, glow, rand, r } = b
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  for (const { xs, w } of falls) {
    const n = xs.length - 1
    const length = -xs[0][1]
    for (let i = 0; i < 62; i++) {
      const f = wrap(t * r(0.36, 0.92) + rand(), 1),
        q = Math.min(Math.floor(f * n), n - 1)
      let u = xs[q][0] + (xs[q + 1][0] - xs[q][0]) * (f * n - q) + r(1, w)
      let v = xs[0][1] + length * f
      line(u, v, u - 1, v + 2 + f * 15, '#fffde1', r(0.54, 1.68), 0.68 * sin(f * PI))
    }
    let u = xs[n][0] + w * 0.5
    for (let j = 0; j < 21; j++) {
      let age = wrap(rand() + t * 0.63, 1),
        dx = r(-1, 1)
      glow(
        u + (age * 69 + 4) * dx,
        -age * r(12, 56),
        10 + age * 31,
        11 + 7 * age,
        p.cloud,
        (1 - age) * 0.72,
      )
    }
    oval(u, 0, 49, 3.8, 0, p.mist, 0.9)
  }
  ctx.restore()
}
export function water(ctx, g, p, world, t, pos, low, reflect, atlas, key, settings) {
  const { W, H, lake, sunX, sunR } = g
  const b = brushes(ctx, world.seed + 105)
  const { rect, line, glow, pick, gradient, r, rand } = b
  const depth = H - lake
  const pixels = reflect.getContext('2d', { alpha: false })
  // Copy into an independent surface. Reusing a live canvas as both source and
  // destination for every ripple forces many browsers to snapshot the full frame.
  const sx = ctx.canvas.width / W,
    sy = ctx.canvas.height / H
  pixels.drawImage(ctx.canvas, 0, 0, W * sx, (lake - 0.8) * sy, 0, 0, reflect.width, reflect.height)
  const sky = mix(p.mist, p.cloud, 0.36)
  rect(
    0,
    lake - 0.76,
    W,
    depth + 1,
    gradient(
      lake,
      depth,
      p.inkWash ? [sky, sky, p.water, mix(p.wet, p.water, 0.56)] : [sky, p.water, p.wet, p.deep],
    ),
  )
  const height = reflect.height
  const rows = low ? 42 : 84
  // Pixel-aligned, vertically reversed spans avoid seams on fractional DPR.
  const row0 = Math.round(lake * sy),
    total = ctx.canvas.height - row0
  ctx.save()
  ctx.setTransform(sx, 0, 0, -1, 0, 0)
  for (let j = 0; j < rows; j++) {
    const start = Math.round(total * Math.pow(j / rows, 1.43))
    const end = Math.round(total * Math.pow((j + 1) / rows, 1.43))
    if (start === end) continue
    const a = start / sy,
      f = start / total
    const ripple = sin(a * 0.68 + t * 1.2) + sin(a * 0.47 + t * 1.56 + sin(a * 0.31 - t * 0.31)) * 1.56
    const shift = clamp((a * 1.42 + sin(a * 0.311 + t) * 2.55 * f) / lake)
    const strip = Math.max(1, (((end - start) * height) / (sy * lake)) * 1.42)
    const hOffset = Math.max(0, height * (1 - shift) - strip)
    ctx.globalAlpha = p.inkWash ? 0.42 - 0.367 * f : 0.52 - 0.29 * f
    const wiggle = ripple * (0.51 + f * 3.4)
    ctx.drawImage(
      reflect,
      0,
      hOffset,
      reflect.width,
      strip,
      wiggle - 11,
      -row0 - end,
      W + 22,
      end - start,
    )
  }
  ctx.restore()
  glow(sunX, lake + depth * 0.38, sunR * 2.6, depth * 0.74, p.sun2, p.inkWash ? 0.088 : 0.33)
  rect(0, lake - 0.5, W, 0.87, p.shine, 0.7)
  const count = p.inkWash ? 109 : low ? 200 : 423
  for (let j = 0; j < count; j++) {
    let u = rand(),
      y = lake + u * u * depth,
      bl = j * 0.833
    let x = wrap(rand() * (W + 105) - pos * (0.027 + u * 0.126), W + 105) - 70
    let length = r(5, 62) * (0.5 + u * 0.9)
    let alpha = r(0.15, 0.47) * (0.67 + sin(bl + t) * 0.33)
    line(x, y, x + length, y, pick([p.mist, p.deep, p.light, p.jade, p.gold]), r(0.55, 1.93), alpha)
  }
  for (let j = 0; j < (p.inkWash ? 54 : low ? 98 : 163); j++) {
    const f = rand(),
      x = sunX + sunR * (rand() - rand()) * (0.39 + 1.4 * f)
    const y = lake + depth * f * 0.83
    const alpha = (sin(t * 2.32 + j * 6.1) * 0.365 + 0.485) * (1 - 0.5 * f)
    line(x, y, x + rand() * 31 + 1, y, j % 3 ? p.shine : p.sun2, r(0.78, 2.45), alpha)
    if (j % 11 === 0) glow(x, y, 27, 6, p.shine, 0.22 * alpha)
  }
  const width = 1420 * g.z,
    travel = W * 0.564 - pos * 0.59 + t * 7
  for (let j = -Math.ceil(travel / width) - 1; j < Math.ceil((W - travel) / width) + 1; j++) {
    const x = travel + width * j
    if (x < -136 || x > W + 136) continue
    const y = lake + depth * 0.246 + 0.96 * sin(t * 1.64)
    const kind = !!(j % 2) !== !!world.scene?.sail ? 'sail' : 'fisher'
    const { c } = atlas.get(
      kind + key,
      230,
      184,
      (pen) => {
        pen.translate(115, 157)
        drawJunk(pen, { palette: p, seed: world.seed, season: settings.season, kind })
      },
      1.13,
    )
    const s = g.z * (p.inkWash ? 0.745 : 0.89)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.014 * sin(1.62 * t))
    ctx.drawImage(c, -115 * s, -157 * s, 230 * s, 184 * s)
    ctx.restore()
    for (let k = 0; k < 18; k++) {
      const u = x - s * (73 + wrap(k * 11 + t * 18, 92)),
        v = y + sin(2.37 * k + 0.53 * t) * 9
      line(u, v, u + 22 * rand(), v, p.shine, 0.9, 0.24 + rand() * 0.42)
    }
  }
}

export function wind(ctx, p, g, settings, t, pos, world, boost) {
  const { W, H, lake } = g
  const { r, rand, dot, line, oval, glow } = brushes(ctx, world.seed ^ 2526)
  const season = settings.season
  if (p.month) monthWeather(ctx, p, g, settings, t, world, pos)
  const count = p.month ? 0 : (settings.quality === 'low' ? 51 : 94) * (p.inkWash ? 0.62 : 1)
  const snow = season === 3
  for (let j = 0; j < count; j++) {
    const z = r(0.46, 1.52),
      u = rand(),
      v = rand(),
      phase = rand() * 6.28
    let x = wrap(u * (W + 89) - (pos * 0.89 + t * 22) * z + 28 * sin(0.88 * t + phase), W + 89) - 43
    let y = wrap(v * (H + 42) + z * t * (snow ? 25 : 37) + 20 * sin(t * 0.86 + phase * 3.6), H + 42) - 21
    let a = sin(t * 2.41 + phase)
    const size = z * z * (p.inkWash ? 1.16 : 1.54)
    if (season === 1) {
      y = lake * (0.22 + 0.97 * v) + 17 * cos(t * 0.74 + j)
      glow(x, y, 6 * z, 6 * z, p.shine, 0.5 + 0.46 * a)
      dot(x, y, 1.65 * z, '#fff5b5', 0.86 + 0.13 * a)
    } else if (snow) {
      dot(x, y, size * 0.87, '#fffef0', 0.78)
      if (z > 1.45) glow(x, y, 7, 7, '#f9fff2', 0.42)
    } else {
      const rot = phase + 0.68 * t + 1.3 * a
      oval(
        x,
        y,
        2.56 * size,
        size * (0.42 + Math.abs(a) * 0.85),
        rot,
        j % 6 === 0 ? p.shadow : p.bloom,
        0.85,
      )
      if (z > 1) line(x, y, x + 2.8 * Math.cos(rot), y + 2.8 * Math.sin(rot), p.light, 1.2, 0.92)
    }
  }
  const lamps = Math.min(22, Math.ceil(Math.sqrt(world.knownReleases) * 2))
  if (p.night < 0.1) return
  for (let j = 0; j < lamps; j++) {
    const u = rand(),
      v = rand(),
      z = 0.42 + rand() * 1.02
    const x = wrap(u * (W + 54) - pos * z * 0.24 + sin(t * 0.44 + j) * 15, W + 54) - 27
    const progress = wrap(v + t * 0.027, 1)
    const y = (0.84 - progress * 0.79) * H
    const opacity = Math.min(1, progress * 10, (1 - progress) * 14) * p.night
    glow(x, y, 18 * z, 19 * z, '#ff9839', opacity * 0.74)
    oval(x, y, 4 * z, 5 * z, 0, '#ff6b24', opacity * 0.91)
    oval(x, y, 2.9 * z, 4.1 * z, 0, '#fff6b7', opacity)
    line(x, y + 4 * z, x, y + 9 * z, p.gold, 0.77, opacity)
  }
}
