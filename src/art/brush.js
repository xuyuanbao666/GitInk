import { random } from '../world.js'

// Drawing primitives shared by browser Canvas, OffscreenCanvas and the Node renderer.
export function brushes(ctx, seed) {
  const rand = random(seed)
  const r = (a, b) => a + (b - a) * rand(),
    pick = (arr) => arr[(rand() * arr.length) | 0]
  const path = (pts, c, w = 1, opacity = 1, fill = false) => {
    ctx.globalAlpha = opacity
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = c
      ctx.fill()
    } else {
      ctx.strokeStyle = c
      ctx.lineWidth = w
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  const poly = (pts, c, opacity = 1) => path(pts, c, 1, opacity, true)
  function dot(x, y, radius, color, opacity = 1) {
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  function oval(x, y, w, h, angle, color, opacity = 1) {
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  function glow(x, y, w, h, c, opacity = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w, h)
    ctx.globalAlpha = opacity
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, c)
    g.addColorStop(0.5, c + '80')
    g.addColorStop(1, c + '00')
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  function gradient(y, h, cols) {
    const g = ctx.createLinearGradient(0, y, 0, y + h)
    cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c))
    return g
  }
  function rect(x, y, w, h, c, o = 1) {
    ctx.fillStyle = c
    ctx.globalAlpha = o
    ctx.fillRect(x, y, w, h)
    ctx.globalAlpha = 1
  }
  function line(x, y, u, v, c, w = 1, o = 1) {
    path(
      [
        [x, y],
        [u, v],
      ],
      c,
      w,
      o,
    )
  }
  function broken(x, y, u, v, sigma, depth = 5, persistence = 0.56) {
    const a = [[x, y]]
    function split(x1, y1, x2, y2, d, z) {
      if (!d) {
        a.push([x2, y2])
        return
      }
      let xx = (x1 + x2) * 0.5,
        yy = (y1 + y2) * 0.5 + r(-z, z)
      split(x1, y1, xx, yy, d - 1, z * persistence)
      split(xx, yy, x2, y2, d - 1, z * persistence)
    }
    split(x, y, u, v, depth, sigma)
    return a
  }
  function texture(width, height, intensity = 1) {
    // Alternating short fibres avoid a uniform digital fill at wallpaper sizes.
    const count = Math.floor(width * height * 0.056 * intensity)
    for (let j = 0; j < count; j++) {
      const x = rand() * width,
        y = rand() * height,
        a = rand()
      rect(x, y, r(0.3, 2.3), r(0.35, 1.45), a > 0.5 ? '#091d28' : '#fff5dd', r(0.02, 0.115))
    }
  }
  return { ctx, rand, r, pick, path, poly, dot, oval, glow, gradient, rect, line, broken, texture }
}
