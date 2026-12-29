import { clamp, random, calendarSeal } from '../world.js'
import { monthWeather } from './weather.js'
import { brushes } from './brush.js'
import { periodKey } from '../period.js'
import { drawJunk } from '../scroll/lake-life.js'
import { palette, mix } from './palette.js'

const tau = 2 * Math.PI,
  sin = Math.sin,
  cos = Math.cos
const mod = (x, n) => ((x % n) + n) % n
function crane(b, p, x, y, s, angle, flap) {
  const { ctx, poly, line, path, dot, oval } = b
  const c = mix(p.ink, '#c6e0da', p.night * 0.68),
    white = mix('#fffae0', p.mist, 0.28)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(s, s)
  line(-3, 0, -17, 2, c, 0.96)
  line(-2, 0.3, -15, 3.7, c, 0.72)
  oval(0, 0, 8, 2.36, 0, c)
  oval(1, -0.4, 6.9, 1.56, 0, white)
  path(
    [
      [5, 0],
      [9, -0.65],
      [12, -2.3],
      [16, -2.6],
    ],
    c,
    1.65,
  )
  line(15, -2.7, 23, -2.5, c, 0.86)
  dot(15, -3.1, 1.1, '#b63823')
  for (const sign of [-1, 1]) {
    let h = sin(flap - 0.24 * sign) * 13 + sign * 2.8
    let n = sin(flap - 0.86) * 9 + sign * 3.6
    poly(
      [
        [4, -1],
        [1, h * 0.6],
        [-4, h],
        [-15, h + n],
        [-11, h + n * 0.32],
        [-6, h * 0.55],
        [-4, 1],
      ],
      c,
    )
    poly(
      [
        [3, 0],
        [-3, h * 0.89],
        [-9, h + n * 0.36],
        [-6, h * 0.53],
        [-4, 0.7],
      ],
      white,
      0.96,
    )
    for (let j = 0; j < 4; j++) line(-7 - j, h + n * 0.27, -11 - j * 1.8, h + n * 0.77 - j * 0.64, c, 1)
  }
  ctx.restore()
}
function skiff(b, p, x, y, scale, t, world) {
  const { ctx, line, poly, oval, rect, glow, dot, path } = b
  if (p.inkWash) {
    ctx.save()
    ctx.translate(x, y + 0.88 * Math.sin(t * 1.51))
    ctx.rotate(0.011 * Math.sin(t * 1.44))
    const sail = world.scene?.sail
    const size = scale * (sail ? 0.583 : 0.76)
    ctx.scale(size * (world.scene?.wind || 1), size)
    drawJunk(ctx, {
      kind: sail ? 'sail' : 'fisher',
      palette: p,
      season: p.season,
      seed: world.cover ? 162 : world.seed,
    })
    ctx.restore()
    return { x, y }
  }
  let c = p.ink,
    g = p.gold,
    red = '#bd432d',
    silk = mix('#f9d797', '#ffbf50', p.night)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.rotate(0.013 * sin(t * 1.3))
  const hull = [
    [-72, -12],
    [-53, -6],
    [-20, -4],
    [29, -4],
    [54, -9],
    [67, -15],
    [59, -5],
    [42, 1],
    [-47, 1],
    [-64, -5],
  ]
  poly(hull, c)
  path(
    [
      [-69, -10],
      [-35, -4],
      [24, -4],
      [54, -8],
      [66, -14],
    ],
    g,
    1.45,
  )
  line(-45, 1, 40, 1, p.deep, 1.46)
  // Woven bamboo cabin, a paper lantern and the ferryman with a long pole.
  poly(
    [
      [-42, -6],
      [-38, -17],
      [-30, -22],
      [-1, -22],
      [8, -18],
      [13, -5],
    ],
    c,
  )
  for (let j = 0; j < 9; j++) {
    const dx = -35 + j * 4.83,
      yt = -21 + j * 0.38
    path(
      [
        [dx, yt],
        [dx - 3.4, yt + 4],
        [dx - 6, -6],
      ],
      j % 3 === 0 ? g : p.green,
      1.05,
    )
  }
  line(-49, -6, -49, -32, c, 1.68)
  line(-52, -33, -37, -33, c, 1.42)
  line(-40, -33, -40, -26, c, 1.23)
  glow(-40, -23, 17, 17, '#ffc868', 0.17 + 0.8 * p.night)
  oval(-40, -23, 4, 5, 0, red)
  oval(-40, -23, 2.4, 4.8, 0, silk)
  dot(27, -32, 3.8, c)
  poly(
    [
      [22, -29],
      [30, -29],
      [33, -14],
      [38, -5],
      [16, -4],
      [22, -17],
    ],
    c,
  )
  poly(
    [
      [23, -28],
      [29, -28],
      [32, -9],
      [15, -10],
      [21, -20],
    ],
    red,
  )
  path(
    [
      [25, -24],
      [34, -19],
      [41, -24],
    ],
    c,
    3.7,
  )
  path(
    [
      [24, -25],
      [17, -17],
      [10, -17],
    ],
    red,
    4,
  )
  path(
    [
      [22, -29],
      [14, -32 + sin(t * 2) * 3],
      [6, -29 + sin(t * 2 - 1) * 3],
    ],
    red,
    1.62,
  )
  poly(
    [
      [15, -33],
      [26, -40],
      [38, -33],
    ],
    c,
  )
  line(13, -33, 39, -33, g, 1.27)
  let pole = sin(t * 0.87) * 13
  line(28 - pole, -42, 59 + pole, 7, c, 1.8)
  line(28 - pole, -42, 58 + pole, 6, g, 0.65)
  ctx.restore()
  for (let k = 0; k < 15; k++) {
    let sx = x + scale * (sin(43 * k + t * 0.46) * 46),
      sy = y + scale * (3 + k * 1.05)
    line(sx, sy, sx + scale * (cos(k * 52) * 15 + 13), sy, k % 3 === 0 ? g : c, 0.95, 0.51)
  }
  return { x, y }
}

function weather(b, p, world, g, settings, t) {
  const { r, rand, ctx, line, glow, dot, oval } = b
  const { W, H, lake } = g
  const season = settings.season
  if (p.month) monthWeather(ctx, p, g, settings, t, world)
  const n = p.month ? 0 : season === 3 ? 132 : season === 0 ? 61 : season === 1 ? 40 : 49
  for (let j = 0; j < n; j++) {
    let offset = rand() * tau,
      s = r(0.36, 1.35),
      v = season === 3 ? 24 : 38
    let x = mod(r(0, W) + t * (season === 1 ? 5 : 22) * s + sin(t * 1.05 + offset) * 25, W + 48) - 24
    let y = mod(r(0, H) + t * v * s, H + 42) - 21
    let a = sin(t * 1.2 + offset)
    let size = (g.skinny ? 1.3 : 1) * s
    if (season === 3) dot(x, y, size * 1.9, '#fffcef', 0.7)
    else if (season === 1) {
      y = lake + H * (0.2 * sin(offset * 20) + 0.03) + sin(t * 0.9 + offset) * 14
      glow(x, y, 5 * s, 5 * s, p.light, 0.58 + 0.34 * a)
      dot(x, y, size, '#ffed90', 0.7)
    } else {
      const angle = t * 1.47 + offset
      oval(
        x,
        y,
        3.8 * size,
        size * (0.45 + Math.abs(a) * 1.48),
        angle,
        j % 4 ? p.bloom : p.shadow,
        0.5 + s * 0.26,
      )
      if (s > 1) line(x, y, x + 2 * cos(angle), y + 2 * sin(angle), p.light, 1, 0.73)
    }
  }
  if (p.night > 0.19) {
    const rr = random(world.seed ^ 132)
    for (let i = 0; i < Math.min(145, world.knownStars); i++) {
      const x = rr() * W,
        y = rr() * H * 0.53,
        r = rr() * 1.7 + 0.82
      if (y < H * 0.265)
        glow(x, y, r * 8, r * 8, '#fff0ba', (0.35 + 0.32 * sin(t * 1.25 + i * 3)) * p.night)
    }
    for (let i = 0; i < Math.min(world.knownReleases, p.month === 9 ? 6 : 13); i++) {
      let x = (0.23 + 0.75 * rand()) * W + sin(t * 0.26 + i) * 14,
        y = lake - mod((0.5 * rand() + t * 0.007) * H, 0.514 * H)
      let s = rand() * 2 + 1.45
      let a = clamp((lake - y) / 60) * clamp((y - lake + 0.514 * H) / 60) * p.night
      glow(x, y, s * 6, s * 6, '#ff9535', 0.45 * a)
      b.rect(x - s, y - s * 1.35, s * 2, s * 2.7, '#ffd388', a)
      line(x - s, y + s, x + s, y + s, '#ca5129', 1.12, a)
    }
  }
}
export function animate(ctx, source, world, settings, g, t, opts = {}) {
  const { W, H, lake, sun } = g
  const p = palette(settings.season, settings.hour, settings.style, world)
  const b = brushes(ctx, world.seed + 8424),
    { glow, r, rand, line, oval, rect, dot } = b
  ctx.save()
  ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (source) {
    ctx.drawImage(source, 0, 0, W, H)
    if (opts.previous && opts.blend < 1) {
      ctx.globalAlpha = 1 - opts.blend
      ctx.drawImage(opts.previous, 0, 0, W, H)
      ctx.globalAlpha = 1
    }
  }
  // Thin sheets of mountain mist at different speeds and depths.
  const quiet = world.scene ? world.scene.mist : clamp((world.idleDays || 0) / 56)
  for (let i = 0; i < 21 + Math.round(10 * quiet); i++) {
    const y = lake - H * r(0.05, 0.31),
      width = r(0.055, 0.24) * W
    let x = mod(rand() * (W + 2 * width) + (i % 2 ? 1 : -1) * t * r(3, 14), W + 2 * width) - width
    glow(
      x,
      y + sin(t * 0.39 + i) * 6,
      width,
      r(6, 37) * (1 + quiet * 0.63),
      p.mist,
      r(0.1, 0.35) * (1 + quiet * 0.27),
    )
  }
  for (const { x, y, bottom, width } of g.falls) {
    for (let i = 0; i < 37; i++) {
      const dx = x + r(-1, 1) * width,
        h = bottom - y
      let v = mod(rand() + t * r(0.4, 1.17), 1)
      const a = y + h * v
      line(dx, a, dx + r(-1, 1), a + v * 17, p.light, r(0.5, 1.8), sin(v * Math.PI) * 0.67)
    }
    glow(x, bottom, 43, 12 + sin(t * 3) * 3, p.mist, 0.84)
  }
  for (let i = 0; i < 107; i++) {
    const y = lake + r(0, 0.23) * H,
      x = sun.x + (rand() - rand()) * sun.r * (1 + ((y - lake) / H) * 6) + sin(t + i) * 4
    line(x, y, x + r(1, 16), y, p.light, 0.93 + 0.72 * rand(), 0.38 + 0.37 * cos(i + t * 2.31))
  }
  // Distort short slices of the reflection only; leave architecture intact.
  if (source && opts.ripples !== false) {
    const tw = source.width / W,
      th = source.height / H
    for (let i = 0; i < 55; i++) {
      const y = lake + r(0.02, 0.19) * H,
        hh = r(0.65, 2.4),
        x = r(0.2, 0.64) * W,
        width = r(0.05, 0.18) * W
      ctx.globalAlpha = 0.57
      ctx.drawImage(
        source,
        x * tw,
        y * th,
        width * tw,
        hh * th,
        x + sin(i + t * 1.84) * 5.5,
        y,
        width,
        hh,
      )
    }
    ctx.globalAlpha = 1
  }
  const scene = world.scene
  const shipX = scene
    ? (g.boatX + 0.037 * scene.wind * sin(t * 0.085)) * W
    : (0.477 + 0.113 * sin(t * 0.067 - 0.48)) * W
  const pos = skiff(
    b,
    p,
    shipX,
    (g.boatY ?? H * (g.skinny ? 0.731 : 0.778)) + sin(t * 1.45) * 0.95,
    clamp(H / 830, 0.72, 1.33) * (scene ? (g.skinny ? 0.75 : 0.86) + scene.strength * 0.13 : 1),
    t,
    world,
  )
  // Birds drift across the valley in a loose, asymmetric V.
  const flock = scene
    ? p.night > 0.78
      ? 0
      : p.rain
        ? 2
        : p.month === 11
          ? scene.flock + 1
          : scene.flock
    : 7
  for (let i = 0; i < flock; i++) {
    const dx = [0, -54, -105, -163, -188, -89, -148, -204, -239, -281][i],
      dy = [0, -22, -30, -51, -62, 19, 37, 56, 71, 81][i]
    const course = scene?.bank === 1 ? 0.69 : 0.82
    let x = mod(W * (scene ? course : 0.706) + 25 * t, W + 425) - 48 + dx,
      y = H * (scene?.birdLine ?? 0.242) + dy * (scene?.wind || 1) + sin(t * 0.67 + i / 4) * 7
    crane(b, p, x, y, i === 0 ? 1.07 : r(0.43, 0.87), -0.083, sin(t * 0.5) * 0.4 + t * 3.4 + i * 0.69)
  }
  weather(b, p, world, g, settings, t)
  if (opts.rings)
    for (const ring of opts.rings) {
      const a = clamp((t - ring.at) / 2.2)
      for (let i = 0; i < 3; i++) {
        const rad = 130 * clamp(a - i * 0.085) ** 0.8
        if (rad === 0) continue
        ctx.strokeStyle = ring.water ? p.light : p.ink
        ctx.globalAlpha = (1 - a) ** 2 * 0.76
        ctx.lineWidth = 2.2 - i * 0.46
        ctx.beginPath()
        ctx.ellipse(ring.x * W, ring.y * H, rad, rad * (ring.water ? 0.23 : 0.78), -0.055, 0, tau)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
  ctx.restore()
  return pos
}

export function inscription(ctx, w, h, world, settings, { title = true, signature = true } = {}) {
  const p = palette(settings.season, settings.hour, settings.style, world)
  const ink = p.inkWash ? (p.night > 0.57 ? '#fbf6e9' : '#191d1c') : mix('#102f34', '#fceccd', p.night),
    stamp = '#b83220'
  const size = Math.min(w * 0.063, h * 0.09),
    x = w * 0.075,
    y = h * 0.141
  ctx.save()
  if (title) {
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font =
      size * (p.inkWash ? 1.13 : 1) +
      (p.inkWash ? 'px Running, Ink, KaiTi, serif' : 'px Ink, KaiTi, serif')
    Array.from('码上山河').forEach((c, i) => ctx.fillText(c, x + size * 0.21, y + i * size * 0.958))
    const a = size * 0.31,
      b = x + size * 0.98,
      v = y + size * 2.47
    ctx.save()
    ctx.translate(b, v)
    ctx.rotate(-0.04)
    ctx.fillStyle = stamp
    ctx.fillRect(-a * 0.58, -a * 0.11, a * 1.16, a * 2.17)
    ctx.strokeStyle = '#fff1d5'
    ctx.lineWidth = a * 0.04
    ctx.strokeRect(-a * 0.51, -a * 0.04, a * 1.02, a * 2.02)
    ctx.fillStyle = '#fff0d5'
    ctx.font = a * 0.9 + 'px Ink, KaiTi, serif'
    const seal = calendarSeal(world.year)
    ctx.fillText(seal[0], 0, a * 0.5)
    ctx.fillText(seal[1], 0, a * 1.41)
    ctx.restore()
  }
  if (signature) {
    const fs = Math.min(w * 0.034, h * 0.054),
      name = '@' + world.login,
      num =
        periodKey(world) +
        '   /   ' +
        world.total.toLocaleString('en-US') +
        (world.total === 1 ? ' contribution' : ' contributions')
    const fade = ctx.createLinearGradient(0, h * 0.78, 0, h)
    fade.addColorStop(0, p.inkWash ? '#12161900' : '#09202a00')
    fade.addColorStop(1, p.inkWash ? '#111819df' : '#061920dd')
    ctx.fillStyle = fade
    ctx.fillRect(0, h * 0.78, w, h * 0.22)
    ctx.fillStyle = p.inkWash ? '#fff9eb' : '#fff4d8'
    ctx.textBaseline = 'alphabetic'
    ctx.font = '600 ' + fs + 'px Cormorant, Georgia, serif'
    ctx.textAlign = 'left'
    ctx.fillText(name, w * 0.04, h * 0.94, w * 0.46)
    ctx.textAlign = 'right'
    ctx.font = '600 ' + fs * 0.79 + 'px Cormorant, Georgia, serif'
    ctx.fillText(num, w * 0.96, h * 0.94, w * 0.43)
  }
  ctx.restore()
}
