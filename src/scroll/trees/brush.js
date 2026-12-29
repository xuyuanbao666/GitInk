import { random } from '../../world.js'
import { mix } from '../../art/palette.js'

// Coordinates inside the atelier are in height units, positive towards the sky.
// Seeded warping keeps a graft and its parent on exactly the same wind-bent trunk.
export function atelier(ctx, kind, { palette: p, season, seed, detail }) {
  const d = detail < 1 ? 0 : detail < 2 ? 1 : 2
  const near = d === 2,
    winter = season === 3,
    n = p.night
  const rng = random(seed ^ 0x6649239)
  const r = (a, b) => a + (b - a) * rng()
  const spread = r(0.84, 1.09),
    wind = r(-0.09, 0.115)
  const phase = r(-1, 1),
    ebb = r(-1, 1)
  const at = (x, h, width) => [
    x * spread + wind * h + 6 * phase * Math.sin(h * 0.057) + ebb * Math.sin(x * 0.045) * 4,
    h + x * Math.sin(h * 0.021) * 0.052 * ebb + Math.sin(x * 0.07) * phase * 2.5 * Math.min(1, h / 8),
    width,
  ]
  const inkWash = p.inkWash === true
  const tone = (color, night, amount = inkWash ? 1 : 0.88) => mix(color, night, n * amount)
  // One inkstone for the bark, needles, hanging leaves and moss. Each step
  // adds water, keeping the light-facing strokes legible even at moonrise.
  const inkScale = inkWash
    ? [
        tone('#19201f', '#090f12'),
        tone('#303633', '#121b1e'),
        tone('#484f4a', '#202b2e'),
        tone('#666d66', '#344245'),
        tone('#8b9086', '#526164'),
        tone('#c1c1b2', '#838f8f'),
      ]
    : null
  const nightInk = inkWash ? tone('#101615', '#060a0b') : tone('#182627', '#061522')
  const dark = inkWash ? inkScale[0] : mix(nightInk, p.pine, 0.22)
  const bark = kind === 'flower' ? '#573331' : kind === 'willow' ? '#59463a' : '#463e35'
  const heart = inkWash ? tone('#373934', '#1b2223') : mix(tone(bark, '#152738'), p.ink, 0.32)
  const amber = inkWash ? inkScale[5] : mix(tone('#a47c4f', '#58747c'), p.gold, 0.15)
  const sap = mix(heart, amber, 0.55)
  const snow = inkWash ? tone('#fffdf6', '#cad2cf') : tone('#fffaf0', '#b5d8e6', 0.92)
  const ice = inkWash ? tone('#d3d6ce', '#748282') : tone('#b4cbd0', '#557d95')
  const alpha = ctx.globalAlpha
  const begin = () => ctx.beginPath()
  function finish(color, opacity = 1) {
    ctx.globalAlpha = alpha * opacity
    ctx.fillStyle = color
    ctx.fill()
  }
  function stroke(color, width, opacity = 1) {
    ctx.globalAlpha = alpha * opacity
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }

  // Append a single loaded brush mark. Using one winding direction lets an entire
  // pigment layer share one fill without punching holes where its strokes overlap.
  function leaf(x, y, dx, dy, width, curve = 0) {
    const norm = width / (Math.hypot(dx, dy) || 1)
    const u = -dy * norm,
      v = dx * norm
    const cx = x + dx * 0.54,
      cy = y + dy * 0.54
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(cx + u * (1 + curve), cy + v * (1 + curve), x + dx, y + dy)
    ctx.quadraticCurveTo(cx + u * (curve - 1), cy + v * (curve - 1), x, y)
  }
  function twig(x, y, cx, cy, tx, ty, w) {
    const l = w / (Math.hypot(tx - x, ty - y) || 1)
    const a = (ty - y) * l,
      b = (x - tx) * l
    ctx.moveTo(x + 0.5 * a, y + 0.5 * b)
    ctx.quadraticCurveTo(cx + a * 0.24, cy + b * 0.24, tx, ty)
    ctx.quadraticCurveTo(cx - a * 0.24, cy - b * 0.24, x - 0.5 * a, y - 0.5 * b)
    ctx.closePath()
  }

  // Hand-laid cambium. Interpolate along each measured branch, vary both edges,
  // then lay broken runs of old bark, fine fissures and light-facing dry brush.
  function wood(points, back = false, root = false) {
    const pts = points.map((a) => at(...a))
    const strand = []
    const rich = pts[0][2] > 3
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1],
        b = pts[k]
      const prev = pts[k - 2] || a,
        next = pts[k + 1] || b
      const length = Math.hypot(a[0] - b[0], a[1] - b[1])
      const steps = !d ? 1 : Math.max(1, Math.round(length / (near && rich ? 2.15 : 6)))
      for (let j = 0; j < steps; j++) {
        const u = j / steps,
          v = 1 - u
        const s = u * u * (3 - 2 * u),
          c1 = u * v * v * 0.32,
          c2 = u * u * v * 0.32
        const jitter = !j || !rich ? 0 : near ? 0.38 : 0.24
        strand.push([
          a[0] + s * (b[0] - a[0]) + c1 * (b[0] - prev[0]) - c2 * (next[0] - a[0]) + r(-jitter, jitter),
          a[1] + s * (b[1] - a[1]) + c1 * (b[1] - prev[1]) - c2 * (next[1] - a[1]) + r(-jitter, jitter),
          (a[2] * v + b[2] * u) * 0.5 * r(0.87, 1.1),
        ])
      }
    }
    strand.push([pts.at(-1)[0], pts.at(-1)[1], pts.at(-1)[2] * 0.5])
    const end = strand.length - 1
    for (let i = 0; i <= end; i++) {
      const a = strand[Math.max(0, i - 1)],
        b = strand[Math.min(end, i + 1)]
      const len = strand[i][2] / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1)
      strand[i].push((b[1] - a[1]) * len, strand[i][1] === 0 ? 0 : (a[0] - b[0]) * len)
    }
    const step = (j, u, start = false) => {
      const [x, h, , nx, nh] = strand[j]
      const q = x + nx * u,
        t = h + nh * u
      if (start) ctx.moveTo(q, t)
      else ctx.lineTo(q, t)
    }
    function stripe(i, j, a, b, jitter = 0) {
      step(i, a, true)
      for (let k = i + 1; k <= j; k++) step(k, a + r(-jitter, jitter))
      for (let k = j; k >= i; k--) step(k, b + r(-jitter, jitter))
      ctx.closePath()
    }
    begin()
    stripe(0, end, -1, 1)
    finish(back ? heart : dark)
    if (d && rich) {
      begin()
      stripe(0, end, -0.86, 0.52, 0.12)
      finish(back ? sap : heart, back ? 0.65 : 0.98)
      begin()
      stripe(0, end, -0.72, -0.38, 0.14)
      finish(sap, 0.95)
      if (near) {
        for (let j = 0; j < 4; j++) {
          begin()
          for (let i = 0; i < end; i += 1 + Math.floor(r(0, 3))) {
            const a = j === 0 ? -0.83 : r(-0.82, 0.8)
            const t = Math.min(i + Math.floor(r(1.4, 6)), end)
            stripe(i, t, a, a + r(0.05, 0.29), 0.09)
          }
          finish([amber, sap, nightInk, dark][j], [0.78, 0.68, 0.67, 0.78][j])
        }
        // Tiny pairs of crossed facets break the parallel grain of the trunk.
        for (const c of [dark, amber]) {
          begin()
          for (let i = 1; i < end; i++) {
            const [x, h, radius, nx, nh] = strand[i]
            if (radius < 2.1 || rng() < 0.35) continue
            const u = r(-0.76, 0.6)
            leaf(
              x + nx * u,
              h + nh * u,
              nx * 0.48 + r(-0.7, 0.4),
              nh * 0.48 + r(-1.2, 0.1),
              r(0.24, 0.62),
              -0.4,
            )
          }
          finish(c, c === dark ? 0.86 : 0.6)
        }
      }
    }
    if (!winter || !d || root) return
    if (!near) {
      begin()
      let down = false
      for (let i = 0; i <= end; i++) {
        const [x, h, radius, , nh] = strand[i]
        if (Math.abs(nh) < 0.38 * radius) {
          down = false
          continue
        }
        if (down) ctx.lineTo(x, h + Math.abs(nh))
        else ctx.moveTo(x, h + Math.abs(nh))
        down = true
      }
      stroke(snow, 1.57, 0.93)
      return
    }
    for (const c of [ice, snow]) {
      begin()
      for (let i = 1; i <= end; i++) {
        const [x, h, radius, , nh] = strand[i - 1]
        const b = strand[i]
        if (Math.abs(nh) < 0.35 * radius || (near && rng() < 0.14)) continue
        const z = Math.abs(nh) + (c === ice ? 0.2 : 0.63)
        const x1 = b[0] - x,
          h1 = b[1] - h + Math.abs(b[4]) - Math.abs(nh)
        leaf(
          x - 0.2 * x1,
          h + z - 0.17 * h1,
          x1 * 1.52,
          h1 * 1.52,
          Math.min(c === ice ? 2.35 : 1.62, radius + 0.54),
          x1 > 0 ? 0.44 : -0.44,
        )
      }
      finish(c, 0.94)
    }
  }

  function foot() {
    const a = kind === 'bamboo' ? 11 : 17
    if (kind !== 'bamboo') {
      wood(
        [
          [3, 8, 10],
          [-3, 4, 7],
          [-12, 2, 2.1],
          [-17, 0, 0.5],
        ],
        false,
        true,
      )
      wood(
        [
          [2, 6, 7],
          [14, 2.5, 2.8],
          [18, 0, 0.25],
        ],
        false,
        true,
      )
    }
    if (!d) return
    const moss = inkWash
      ? [dark, inkScale[2], winter ? snow : inkScale[4]]
      : [dark, p.leaf, winter ? snow : p.ochre]
    for (const c of moss) {
      begin()
      const count = near ? 31 : 6
      for (let k = 0; k < count; k++) {
        const x = r(-a, a),
          y = r(0, 3.1)
        leaf(x, y, r(-3.2, 2.9), r(1.4, 7.2), r(0.45, 1.63), -0.6)
      }
      finish(c, c === dark ? 0.98 : 0.66)
    }
  }
  return {
    ctx,
    d,
    near,
    rng,
    r,
    p,
    n,
    season,
    winter,
    at,
    tone,
    inkScale,
    dark,
    heart,
    amber,
    sap,
    snow,
    ice,
    begin,
    finish,
    stroke,
    leaf,
    twig,
    wood,
    foot,
  }
}
