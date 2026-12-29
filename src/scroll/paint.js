import { cinnabar } from '../art/song.js'
import { brushes } from '../art/brush.js'
import { mix, palette } from '../art/palette.js'
import { clamp, random } from '../world.js'

// The base drawing uses pigments that fade toward rice paper in the distance.
export function pigment(settings, world) {
  let p = palette(settings.season, settings.hour, settings.style, world)
  const n = p.night
  const midnight = '#031327'
  p.sky = mix(p.zenith, midnight, n * 0.35)
  p.sun = mix(p.sun, '#fffedf', n)
  p.shine = mix('#fff3be', '#ffde85', n)
  p.cloud = mix('#fff4d8', '#8cbcc9', n)
  p.bronze = mix('#8c5d30', '#d29a53', n)
  p.orange = mix('#c33b22', '#f16b34', n)
  p.char = mix('#102629', '#04101c', n)
  p.snow = settings.season === 3
  p.blade = mix('#71eee1', '#58e5ff', n)
  p.wet = mix(p.jade, midnight, 0.3 + 0.37 * n)
  if (p.inkWash) {
    p.sky = p.zenith
    p.shine = mix('#fffaf0', '#fbe9c4', n)
    p.cloud = mix('#faf8f1', '#a2b5bf', n)
    p.bronze = mix('#64553f', '#cba872', n)
    p.char = mix('#101517', '#060d13', n)
    p.blade = mix('#c2dad9', '#c9eff3', n)
    p.wet = mix(p.water, p.deep, 0.24 + 0.26 * n)
  }
  return p
}
export function paperKey(settings) {
  const { season, hour } = settings
  // Quantise only expensive static pigments. Live light, clouds, water and lanterns are continuous.
  const twilight =
    hour < 4.6 || hour >= 19.5
      ? 0
      : hour < 5.3
        ? 1
        : hour < 5.9
          ? 2
          : hour < 6.5
            ? 3
            : hour < 8.6
              ? 4
              : hour < 14.6
                ? 5
                : hour < 17.6
                  ? 6
                  : hour < 18.2
                    ? 7
                    : hour < 18.8
                      ? 8
                      : 9
  return (settings.style || 'ink') + season + '|' + twilight + '/'
}
export function silk(ctx, atlas, W, H, seed, night) {
  const plate = atlas.get(
    'silk',
    384,
    384,
    (cc) => {
      const r = random(seed ^ 297754)
      const im = cc.createImageData(cc.canvas.width, cc.canvas.height)
      const data = im.data
      for (let i = 0; i < data.length; i += 4) {
        const dark = r() < 0.52
        const v = dark ? 15 : 251
        data[i] = v
        data[i + 1] = v + 3
        data[i + 2] = dark ? v + 12 : 220
        data[i + 3] = Math.floor(18 * r() * r())
      }
      cc.putImageData(im, 0, 0)
      const b = brushes(cc, seed)
      for (let k = 0; k < 1000; k++) {
        let x = r() * 384,
          y = r() * 384
        b.line(x, y, x + r() * 6, y + (r() - 0.5) * 3, r() > 0.5 ? '#fff7ed' : '#361d16', 0.3, 0.096)
      }
    },
    0.88,
  )
  ctx.save()
  ctx.globalAlpha = night > 0.5 ? 0.5 : 0.69
  ctx.fillStyle = plate.pattern ??= ctx.createPattern(plate.c, 'repeat')
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

export function atmosphere(ctx, atlas, g, world, p, t, settings) {
  const { W, H, lake, sunX, sunY, sunR: r } = g
  const b = brushes(ctx, world.seed ^ 1247)
  const { rect, gradient, line, dot, glow, rand } = b
  const n = p.night
  rect(0, 0, W, H, gradient(0, lake, [p.sky, mix(p.paper, p.sky, 0.38), p.paper, p.haze, p.mist]))
  glow(sunX, sunY, W * 0.63, H * 0.39, p.haze, 0.58)
  const rng = random(world.seed + 872)
  if (n > 0.01) {
    const count = Math.min(240, 36 + world.knownStars)
    for (let j = 0; j < count; j++) {
      const x = rng() * W,
        y = rng() * lake * 0.706,
        mag = rng(),
        rad = 0.5 + 1.7 * mag ** 5,
        a = n * (0.57 + 0.38 * Math.sin(j + t * 0.8))
      dot(x, y, rad, p.shine, a)
      if (mag > 0.89) {
        glow(x, y, rad * 7, rad * 7, p.shine, a * 0.36)
        line(x, y - rad * 3, x, y + rad * 3, p.shine, 0.78, a)
        line(x - rad * 2, y, x + rad * 2, y, p.shine, 0.78, a)
      }
    }
  }
  const x = sunX,
    y = sunY
  if (p.inkWash) {
    cinnabar(b, p, x, y, r * 0.85 * (p.sunScale || 1))
    return
  }
  glow(x, y, r * 3.5, r * 3.5, n > 0.5 ? '#b9ecef' : p.sun2, n * 0.24 + (p.inkWash ? 0.091 : 0.31))
  glow(x, y, r * 1.77, r * 1.77, n > 0.5 ? '#ffffdd' : p.inkWash ? '#fffdf6' : '#fff6d6', 0.56)
  dot(x, y, r, gradient(y - r, r * 2, [p.sun, mix(p.sun, p.sun2, 0.48), p.sun2]))
  const { c } = atlas.get(
    'solar',
    240,
    240,
    (cc) => {
      let a = brushes(cc, 4203)
      for (let j = 0; j < 2800; j++) {
        let q = a.rand() * 6.283,
          k = Math.sqrt(a.rand()) * 116
        a.dot(
          120 + Math.cos(q) * k,
          120 + Math.sin(q) * k,
          a.r(0.2, 1.9),
          a.pick(['#fff2cb', '#fff6d1', '#704525']),
          a.r(0.03, 0.16),
        )
      }
    },
    0.8,
  )
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2)
  if (n > 0.05) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.clip()
    for (let j = 0; j < 45; j++) {
      const a = rand() * Math.PI * 2,
        dr = (0.56 + 0.5 * rand()) * r,
        sz = rand() * r * 0.28
      glow(x + Math.cos(a) * dr, y + Math.sin(a) * dr, sz, sz, p.water, n * 0.16)
    }
    ctx.restore()
  }
  for (let j = 0; j < 46; j++) {
    let v = y + r * (0.11 + rand() * 0.89),
      u = x + r * (rand() - 0.5) * 2 + Math.sin(t * 0.22 + j * 0.4) * r * 0.34
    line(
      u - r * rand() * 1.24,
      v,
      u + r * rand() * 0.92,
      v,
      p.paper,
      0.55 + rand() * 1.67,
      rand() * 0.38,
    )
  }
  // Overlaid mineral-gold rims, broken at the lower edge by the passing haze.
  for (let j = 0; j < 2; j++) {
    ctx.save()
    ctx.lineWidth = 0.82
    ctx.strokeStyle = p.shine
    ctx.globalAlpha = (p.inkWash ? 0.17 : 0.55) - j * 0.12
    ctx.beginPath()
    ctx.arc(x, y, r + 4 + j * 6, 2.7, 6.46)
    ctx.stroke()
    ctx.restore()
  }
}

export function air(b, p, g, offset, t, band) {
  const { W, H } = g
  const { r, glow } = b
  const count = band === 0 ? 20 : 12
  for (let j = 0; j < count; j++) {
    const w = r(140, 520),
      h = p.inkWash ? r(16, 59) : r(4, 36),
      drift = (j % 2 ? 1 : -1) * t * ((j % 6) + 4)
    const period = W + w * 2
    let x = (r(0, W) - offset * r(0.7, 1.1) + drift) % period
    const y =
      H * (band === 0 ? r(0.12, 0.425) : band === 1 ? r(0.333, 0.633) : r(0.55, 0.744)) +
      Math.sin(j + t * 0.33) * 6
    x = ((((x + w) % period) + period) % period) - w
    const softness = p.inkWash ? (1 - p.night * 0.58) * (band === 0 ? 0.32 : 0.68) : 1
    glow(x, y, w, h, p.cloud, r(0.105, 0.38) * (band === 0 ? 0.7 : 1) * softness)
    glow(x + w * 0.21, y + h * 0.14, w * 0.62, h * 0.48, p.cloud, r(0.17, 0.37) * softness)
  }
}

export function distantRange(ctx, p, seed, layer) {
  const b = brushes(ctx, seed)
  const { r, rand, pick, path, gradient, poly, line, dot } = b
  const n = 2280,
    cy = 459
  const phases = Array.from({ length: 11 }, () => rand() * 6.28)
  const k = (x, i) => Math.sin((x / n) * Math.PI * 2 * i + phases[i % 11])
  let ridge = []
  for (let x = 0; x <= n; x += 2) {
    const rise =
      1.1 + 0.63 * k(x, 3) + 0.52 * k(x, 5) + 0.36 * k(x, 11) + 0.26 * k(x, 18) + 0.133 * k(x, 29)
    const top = cy - (16 + rise * 56 + 6 * k(x, 67) + 3.2 * k(x, 88) + r(-4, 4))
    ridge.push([x, top])
  }
  ridge[ridge.length - 1][1] = ridge[0][1]
  const base = mix(p.blue, p.green, rand() * 0.4)
  const silhouette = mix(p.mist, base, p.inkWash ? 0.225 + 0.115 * layer : 0.33 + 0.14 * layer)
  poly([...ridge, [n, 552], [0, 552]], gradient(61, 470, [silhouette, silhouette, p.mist]), 0.76)
  if (!p.inkWash) path(ridge, p.gold, 0.81, 0.59)
  for (let j = 0; j < 3400; j++) {
    const [x, y] = pick(ridge)
    let root = y + rand() ** 2 * 126
    line(
      x,
      root,
      x + r(-4, 4),
      root + r(0.62, 28),
      pick([p.ink, p.gold, p.jade]),
      r(0.4, 2.7),
      r(0.015, 0.12),
    )
    if (j % 5 === 0) dot(x, y - 0.3, r(0.65, 1.96), base, 0.24)
  }
}

// Broken cliff edges and vertical "hemp fibre" brush strokes in a shared coordinate system.
export function cliff(b, p, x, y, w, h, style = 0, depth = 0) {
  const { ctx, r, rand, pick, path, poly, gradient, line, dot, broken, rect } = b
  const foot = y + h
  const cap = style === 1 ? 0.38 : style === 2 ? 0.1 : 0.19
  const edge = broken(x - w * cap, y, x + w * cap, y, 3.6, 5)
  const side = (sign) => {
    const list = []
    let v = x + sign * w * cap,
      z = y
    for (let i = 1; i <= 7; i++) {
      const tx = x + sign * w * (cap + (1 - cap) * (i / 7) ** 1.7 + r(-0.064, 0.063))
      const ty = y + h * (i === 7 ? 1 : (i + r(-0.34, 0.43)) / 7)
      const points = broken(z, v, ty, tx, w * r(0.025, 0.12), 4).map((a) => [a[1], a[0]])
      list.push(...points)
      v = tx
      z = ty
    }
    return list
  }
  const q = [...side(-1).reverse(), ...edge, ...side(1)]
  const shadow = mix(p.deep, p.char, 0.42)
  const teal = mix(p.green, p.jade, 0.66)
  const light = p.snow ? p.light : mix(p.green, p.ochre, 0.44)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(q[0][0], foot)
  for (let pt of q) ctx.lineTo(...pt)
  ctx.closePath()
  ctx.clip()
  rect(x - w * 1.36, y - 30, w * 2.72, h + 45, gradient(y, h, [light, teal, p.blue, shadow, p.wet]))
  const spine = broken(y, x - w * 0.08, foot, x - w * 0.57, w * 0.14, 7).map((a) => a.reverse())
  poly([...spine, [x + 1.25 * w, foot], [x + w * 1.3, y - 12]], shadow, 0.51)
  const cols = [p.ink, p.deep, p.char, p.green, p.gold, p.ochre, p.jade, p.blue, p.blue]
  for (let j = 0; j < 74; j++) {
    let sx = x + r(-1.02, 1.04) * w,
      sy = y - r(-h * 0.53, h * 0.05)
    let u = (sx - x) / w,
      dx = (u * 0.37 - 0.18) * w
    const vein = broken(sy, sx, foot, sx + dx, w * 0.07, 5).map((a) => a.reverse())
    const col = u < 0 ? pick([light, p.gold, teal, ...cols]) : pick([shadow, shadow, p.pine, ...cols])
    poly([...vein, [sx + dx + r(5, 29), foot], [sx + r(-4, 4), sy]], col, r(0.063, 0.28))
    path(vein, pick(cols), r(0.36, 1.7), r(0.14, 0.44))
  }
  for (let j = 0; j < Math.min(1500, 300 + w * h * 0.017); j++) {
    const u = r(-1, 1),
      sx = x + w * u,
      sy = y + h * rand()
    let k = r(3, 34)
    const vein = broken(sy, sx, sy + k, sx + u * k * 0.22 - k * 0.13, 2.7, 3).map((a) => a.reverse())
    path(vein, pick(cols), r(0.4, 1.91), r(0.11, 0.63))
  }
  for (let j = 0; j < 340; j++) {
    const [u, z] = pick(q)
    dot(
      u + r(-10, 10),
      z + r(-3, 8),
      r(0.35, 2.9),
      pick([p.gold, shadow, p.leaf, p.pine]),
      r(0.21, 0.86),
    )
  }
  if (depth > 0) rect(x - w * 1.32, y - 12, w * 2.64, h + 22, p.mist, depth)
  if (style !== 1)
    rect(
      x - w * 1.32,
      y - 12,
      w * 2.64,
      h + 22,
      gradient(y, h, [p.cloud + '00', p.cloud + '00', p.cloud + '05', p.cloud + '3b', p.cloud + 'd9']),
    )
  ctx.restore()
  path(q, mix(p.deep, p.gold, 0.38), 1.05, 0.82)
  path(edge, p.snow ? p.light : p.gold, p.snow ? 5 : 1.6, 0.86)
  return edge
}
