import { atelier } from '../places/ink.js'
import { mix } from '../../art/palette.js'

// Use the same wood, gilding and lamplight as the temples along the riverbank.
export function riverBrush(ctx, options) {
  const b = atelier(ctx, options)
  const { c, dark, fill, stroke } = b
  const tint = (day, night) => mix(day, night, dark)
  const path = (pts) => {
    ctx.beginPath()
    ctx.moveTo(...pts[0])
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i]
      if (a.length === 2) ctx.lineTo(...a)
      else if (a.length === 4) ctx.quadraticCurveTo(...a)
      else ctx.bezierCurveTo(...a)
    }
  }
  const ink = (points, pigment = c.ink, width = 0.75, alpha = 1) => {
    path(points)
    stroke(pigment, width, alpha)
  }
  const paint = (points, pigment, edge = c.ink, width = 0.6, alpha = 1) => {
    path(points)
    ctx.closePath()
    fill(pigment, alpha)
    if (edge) stroke(edge, width, alpha)
  }
  function glint(x, y, w, h, pigment, a) {
    ctx.beginPath()
    ctx.moveTo(x - w, y)
    ctx.quadraticCurveTo(x + w * 0.34, y - h, x + w, y)
    ctx.quadraticCurveTo(x + w * 0.25, y + h, x - w, y)
    fill(pigment, a)
  }
  return { ...b, tint, ink, paint, glint, season: options.season, reflection: options.reflection }
}
