import { inkBlade, inkSkirt, inkSash } from './rider/ink.js'
import { pen, limit } from './rider/pen.js'
import { blade } from './rider/blade.js'
import { skirt, sash } from './rider/robe.js'
import { upperRobe } from './rider/sleeves.js'
import { portrait } from './rider/portrait.js'

/** The caller owns translation, scale and facing. The feet meet the blade at y=0. */
export function drawRider(
  ctx,
  { time = 0, boost = 0, climb = 0, night = 0, reducedMotion = false, ink = false } = {},
) {
  const p = pen(ctx, {
    ink,
    time,
    boost: limit(boost),
    climb: Math.max(-1, Math.min(1, climb)),
    night: limit(night),
    reducedMotion,
  })
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (ink) {
    inkBlade(p)
    inkSkirt(p)
  } else {
    blade(p)
    skirt(p)
  }
  ctx.save()
  p.hinge(0, -96, 0.018 * p.S(p.t * 2.26) + p.boost * 0.151 - p.climb * 0.083)
  upperRobe(p)
  portrait(p)
  ctx.restore()
  if (ink) inkSash(p)
  else sash(p)
  ctx.restore()
}
