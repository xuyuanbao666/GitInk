// Drawing units are relative to a standing figure 190 units tall. The same
// outlines work on Canvas, OffscreenCanvas and 4K exports without any bitmaps.
const outlines = new Map()
const arity = { M: 2, L: 2, Q: 4, C: 6, Z: 0 }

function compile(source) {
  const tokens = source.match(/[MLCQZ]|-?(?:\d+(?:\.\d*)?|\.\d+)/g)
  const ops = []
  let op
  for (let i = 0; i < tokens.length;) {
    if (tokens[i] in arity) op = tokens[i++]
    const n = arity[op]
    if (n == null || n + i > tokens.length) throw new Error('Malformed brush contour')
    ops.push([op, ...tokens.slice(i, i + n).map(Number)])
    i += n
    op = op === 'M' ? 'L' : op === 'Z' ? null : op
  }
  return ops
}

export const limit = (x) => Math.max(0, Math.min(1, x))

function colour(a, b, t) {
  let c = 0
  for (const shift of [16, 8, 0]) {
    const x = (a >> shift) & 255
    c |= Math.round(x + (((b >> shift) & 255) - x) * t) << shift
  }
  return '#' + (0x1000000 + c).toString(16).slice(1)
}

export function pen(ctx, state) {
  const { time, boost, climb, night, reducedMotion } = state
  const t = reducedMotion ? 0.6 : time
  const S = Math.sin
  const tint = (a, b) => colour(a, b, night)
  const tone = state.ink
    ? {
        ink: tint(0x252622, 0x161917),
        silk: tint(0xfffbee, 0xe3e6e4),
        pearl: tint(0xeee8d8, 0xbdc8cb),
        shade: tint(0xc6c4b8, 0x7c8b98),
        deep: tint(0x797d75, 0x535c5b),
        lapis: tint(0x363a36, 0x232b2b),
        jade: tint(0x66746b, 0x556661),
        leaf: tint(0x6a675d, 0x86877c),
        glint: tint(0xc2beae, 0xa9aea6),
        bronze: tint(0x49463e, 0x323837),
        cinnabar: tint(0xa92e20, 0x9a3023),
        coral: tint(0xbd4430, 0xb54836),
        skin: tint(0xf4e9d3, 0xe1d6c1),
        blush: tint(0xc8b699, 0xb2aa97),
        skinLine: tint(0x473b30, 0x353330),
        hair: tint(0x141512, 0x0f110f),
        sheen: tint(0x444741, 0x353a38),
        edge: tint(0xece6d5, 0xb8c1be),
      }
    : {
        ink: tint(0x172f3c, 0x0c182e),
        silk: tint(0xfffdf1, 0xe8f8fd),
        pearl: tint(0xf1edda, 0xbdd5e4),
        shade: tint(0xbbceca, 0x7c9aaa),
        deep: tint(0x527c7e, 0x456779),
        lapis: tint(0x0c4655, 0x0c384e),
        jade: tint(0x178181, 0x1e8087),
        leaf: tint(0xe8bb62, 0xe4b572),
        glint: tint(0xffedb0, 0xffefc3),
        bronze: tint(0x8a5532, 0x84523c),
        cinnabar: tint(0xd23a20, 0xb92b2a),
        coral: tint(0xff7450, 0xef6945),
        skin: tint(0xffe1c0, 0xeacbb8),
        blush: tint(0xd79472, 0xb37969),
        skinLine: tint(0x7e4536, 0x4a2f37),
        hair: tint(0x101927, 0x090e1d),
        sheen: tint(0x456176, 0x415975),
        edge: tint(0xffdfa1, 0x98ede9),
      }
  const gradient = (x1, y1, x2, y2, ...colours) => {
    const g = ctx.createLinearGradient(x1, y1, x2, y2)
    colours.forEach((v, i) => g.addColorStop(i / (colours.length - 1), v))
    return g
  }
  const mark = (fill, stroke, width, path) => {
    if (fill) {
      ctx.fillStyle = fill
      if (path) ctx.fill(path)
      else ctx.fill()
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      if (path) ctx.stroke(path)
      else ctx.stroke()
    }
  }

  function contours(warp) {
    return (d, fill, stroke, width = 0.65) => {
      let outline = outlines.get(d)
      if (!outline) {
        outline = {}
        outlines.set(d, outline)
      }
      if (!warp && typeof Path2D !== 'undefined') {
        outline.path ||= new Path2D(d)
        mark(fill, stroke, width, outline.path)
        return
      }
      outline.ops ||= compile(d)
      ctx.beginPath()
      for (const [op, x, y, u, v, r, s] of outline.ops) {
        if (op === 'Z') {
          ctx.closePath()
          continue
        }
        const a = warp ? warp(x, y) : y
        if (op === 'M') ctx.moveTo(x, a)
        else if (op === 'L') ctx.lineTo(x, a)
        else if (op === 'Q') ctx.quadraticCurveTo(x, a, u, warp ? warp(u, v) : v)
        else ctx.bezierCurveTo(x, a, u, warp ? warp(u, v) : v, r, warp ? warp(r, s) : s)
      }
      mark(fill, stroke, width)
    }
  }

  function dot(x, y, rx, ry, fill, stroke, width = 0.5, angle = 0) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
    mark(fill, stroke, width)
  }

  function glow(x, y, rx, ry, c, opacity = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, c)
    g.addColorStop(0.29, c + '83')
    g.addColorStop(1, c + '00')
    ctx.globalAlpha *= opacity
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }

  function hinge(x, y, angle) {
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.translate(-x, -y)
  }

  // A travelling wave for the silhouette AND all its ink and gold details.
  // At the seam the displacement and slope both approach zero.
  function wind(start, length, amplitude, phase = 0, lift = 0) {
    return (x, y) => {
      const u = limit((start - x) / length)
      const force = u * u * (1.85 - 0.85 * u)
      const a = S(t * 3.57 + phase - u * 6.26)
      const b = S(t * 5.63 + 0.45 * phase - u * 10.73)
      return (
        y +
        force *
          ((a + 0.38 * b) * amplitude * (1 + 0.38 * boost) - lift * boost + climb * amplitude * 0.43)
      )
    }
  }
  return {
    ink: state.ink,
    ctx,
    t,
    S,
    boost,
    climb,
    night,
    tone,
    gradient,
    contours,
    draw: contours(),
    dot,
    glow,
    hinge,
    wind,
  }
}
