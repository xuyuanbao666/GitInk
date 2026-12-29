import { random } from '../../world.js'
import { mix } from '../../art/palette.js'

export const tau = Math.PI * 2
export const lerp = (a, b, t) => a + (b - a) * t
export const sample = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

// Reinterpret the painted joinery as bare timber. Only the lanterns use
// cinnabar, so red columns and pennants cannot turn into bright accents.
function inkPigments(tint) {
  return {
    ink: tint('#162024', '#0b1114'),
    shadow: tint('#10191c', '#070c0f'),
    tile: tint('#293235', '#12191d'),
    slate: tint('#485052', '#222b2e'),
    turquoise: tint('#576062', '#333d40'),
    celadon: tint('#c4c5bc', '#7a8584'),
    stone: tint('#979d98', '#475356'),
    cloud: tint('#dadad0', '#697577'),
    ivory: tint('#ede9dd', '#919997'),
    plaster: tint('#f6f2e7', '#899290'),
    white: tint('#f9f7ef', '#b9c1bf'),
    red: tint('#343634', '#1b2121'),
    vermilion: tint('#525048', '#333431'),
    rose: tint('#b8b1a0', '#67665d'),
    lacquer: tint('#202727', '#101718'),
    wood: tint('#353837', '#161d1e'),
    bronze: tint('#776f60', '#4c4841'),
    gold: tint('#99988d', '#62675f'),
    gilt: tint('#e7e4d8', '#a6aaa1'),
    lemon: tint('#f6f2e7', '#ffebc1'),
    bloom: '#e78056',
    ember: tint('#b53727', '#c5492d'),
    snow: tint('#fffdf6', '#cad2cf'),
    ice: tint('#e0e2dc', '#869696'),
    glow: '#f4d6a1',
  }
}

// Mineral green, azurite, cinnabar and gold leaf. Pigments borrow the same sky
// and water colours as the scroll, but the light comes through the paper panes.
export function atelier(ctx, { palette: p, season = 0, seed = 0, lit = true }) {
  const rng = random(seed),
    r = (a, b) => lerp(a, b, rng())
  const dark = p.night || 0,
    snow = season === 3
  const tint = (day, night) => mix(day, night, dark)
  const inkWash = p.inkWash === true
  const c = inkWash
    ? inkPigments(tint)
    : {
        ink: mix(p.ink, '#111b25', 0.48),
        shadow: tint('#202228', '#081322'),
        tile: mix(p.deep, p.blue, 0.38),
        slate: mix(p.blue, p.ink, 0.45),
        turquoise: mix(p.jade, p.deep, 0.36),
        celadon: mix(p.mist, p.jade, 0.51),
        stone: tint('#77857b', '#293d50'),
        cloud: tint('#c7cbaf', '#5a7786'),
        ivory: tint('#f5eac8', '#8ca3a8'),
        plaster: tint('#fff4da', '#688493'),
        white: tint('#fff9df', '#a1bccb'),
        red: tint('#af4124', '#783526'),
        vermilion: tint('#db5c2e', '#a64628'),
        rose: tint('#f6a45d', '#ed7d3c'),
        lacquer: tint('#682c20', '#331e24'),
        wood: tint('#734122', '#351e24'),
        bronze: tint('#9b6232', '#754324'),
        gold: tint('#d6a051', '#c48645'),
        gilt: tint('#fae09a', '#ffd684'),
        lemon: tint('#fff3be', '#fff6b6'),
        bloom: tint('#ff9e37', '#ff7a21'),
        ember: tint('#d8331a', '#e44918'),
        snow: tint('#fff8e7', '#a3c9da'),
        ice: tint('#bececb', '#587c94'),
        glow: tint('#ffce65', '#ff953f'),
      }
  const opacity = ctx.globalAlpha
  const { a, b } = ctx.getTransform()
  const density = Math.hypot(a, b)
  // Keep brush texture on an independent stream so it cannot relocate
  // houses, switch windows on or off, or change the layout between scales.
  const bristle = random(seed ^ 0x94a630)
  function fill(color, alpha = 1) {
    if (alpha !== 1) ctx.globalAlpha = opacity * alpha
    ctx.fillStyle = color
    ctx.fill()
    if (alpha !== 1) ctx.globalAlpha = opacity
  }
  function stroke(color, width, alpha = 1) {
    if (alpha !== 1) ctx.globalAlpha = opacity * alpha
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
    if (alpha !== 1) ctx.globalAlpha = opacity
  }
  function path(points, close = false) {
    ctx.beginPath()
    ctx.moveTo(points[0][0], points[0][1])
    for (let j = 1; j < points.length; j++) ctx.lineTo(points[j][0], points[j][1])
    if (close) ctx.closePath()
  }
  const line = (pts, col, w = 0.75, a = 1) => {
    path(pts)
    stroke(col, w, a)
  }
  const shape = (pts, col, a = 1) => {
    path(pts, true)
    fill(col, a)
  }
  const bar = (x, y, w, h, col, a = 1) => {
    ctx.fillStyle = col
    if (a !== 1) ctx.globalAlpha = opacity * a
    ctx.fillRect(x, y, w, h)
    if (a !== 1) ctx.globalAlpha = opacity
  }
  function oval(x, y, w, h, col, a = 1, angle = 0) {
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, angle, 0, tau)
    fill(col, a)
  }
  function wash(x, y, u, v, ...colors) {
    const g = ctx.createLinearGradient(x, y, u, v)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  function light(x, y, rx, ry, intensity = 1, color = c.glow) {
    if (!lit || intensity <= 0) return
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(0.32, color + '9d')
    g.addColorStop(1, color + '00')
    bar(-1, -1, 2, 2, g, inkWash ? intensity * 0.63 : intensity)
    ctx.restore()
  }
  // A little dry-brush variation along the dark borders keeps straight chapel
  // beams legible at poster resolution without outlining every face in black.
  function hairline(x, y, u, v, col, w = 0.55, opacity = 0.8) {
    const dist = Math.hypot(x - u, y - v)
    const jitter = inkWash ? (a, b) => lerp(a, b, bristle()) : r
    const pts = sample(Math.max(3, Math.floor(dist * 0.16)), (t) => [
      lerp(x, u, t) + jitter(-0.11, 0.11),
      lerp(y, v, t) + jitter(-0.16, 0.16),
    ])
    line(pts, col, w, opacity)
  }
  function patina(x, y, w, h, count, amount = 0.16) {
    for (let i = 0; i < count; i++) {
      const t = rng()
      const col = t < 0.5 ? c.ink : c.ivory
      const px = r(x, x + w),
        py = r(y, y + h)
      const dx = r(0.18, 1.88),
        dy = r(0.19, 0.75),
        alpha = amount * (0.4 + rng() * 0.55)
      if (!inkWash) bar(px, py, dx, dy, col, alpha)
      else if (t < 0.24 || t > 0.67) {
        const end = Math.min(x + w, px + dx * 3)
        shape(
          [
            [px, py],
            [px + (end - px) * 0.22, py - dy],
            [end, py + 0.28],
          ],
          col,
          alpha,
        )
      }
    }
  }
  function local(x, y, scale, draw, mirror = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(scale * mirror, scale)
    draw()
    ctx.restore()
  }
  function lantern(x, y, size = 3, wire = 3) {
    const n = lit ? dark : 0,
      k = size / 4
    line(
      [
        [x, y],
        [x, y + wire + size],
      ],
      c.ink,
      0.54,
    )
    local(x, y + wire, k, () => {
      light(0, 5, 22, 24, n * 0.43)
      bar(-1.52, -0.38, 3.04, 1.35, c.shadow)
      bar(-1.8, 0.13, 3.6, 0.48, c.gold)
      const lamp = wash(
        -4.1,
        0,
        4.1,
        0,
        c.lacquer,
        c.ember,
        mix(inkWash ? '#d84c32' : c.vermilion, c.lemon, n),
        mix(c.ember, c.bloom, n),
        inkWash ? '#812820' : c.red,
      )
      oval(0, 5, 4.13, 4.83, lamp)
      for (const s of [-1, 1]) {
        for (const q of [1.38, 3.62]) {
          ctx.beginPath()
          ctx.moveTo(s * 0.48, 0.64)
          ctx.bezierCurveTo(s * q, 2, s * q, 8, s * 0.68, 9.44)
          stroke(c.gilt, 0.36, 0.54)
        }
      }
      oval(-1.86, 3.43, 0.68, 1.2, c.lemon, 0.52, -0.48)
      bar(-1.56, 9.15, 3.12, 1.09, c.wood)
      bar(-1.75, 9.63, 3.5, 0.58, c.gold)
      oval(0, 10.86, 0.77, 0.86, c.ember)
      shape(
        [
          [0, 10.64],
          [0.81, 14.7],
          [-0.34, 15.82],
          [-0.55, 12.06],
        ],
        inkWash ? c.ember : c.red,
      )
      line(
        [
          [0, 11.53],
          [0.35, 15.3],
        ],
        c.rose,
        0.29,
      )
      light(0, 5, 8.4, 9.6, n * 0.7, inkWash ? c.glow : '#ffbd44')
    })
  }
  return {
    ctx,
    inkWash,
    bristle,
    c,
    lit,
    dark,
    snow,
    rng,
    r,
    shape,
    stroke,
    fill,
    path,
    line,
    bar,
    oval,
    wash,
    light,
    hairline,
    patina,
    local,
    lantern,
    density,
  }
}
