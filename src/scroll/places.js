import { atelier } from './places/ink.js'
import { pagoda, hall, pavilion, gate } from './places/timber.js'
import { village, bridge, rope } from './places/riverside.js'

const painters = { pagoda, hall, pavilion, gate, village, bridge, rope }

// Each landmark sits on its local baseline. A transparent backing lets the
// caller layer open doorways, arch spans and balustrades over the landscape.
export function drawPlace(ctx, kind, options) {
  if (!Object.hasOwn(painters, kind)) return
  const { fillStyle, strokeStyle } = ctx
  ctx.save()
  try {
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    painters[kind](atelier(ctx, options))
  } finally {
    ctx.restore()
    // Some headless Canvas hosts restore their native brushes but keep stale
    // values in the JavaScript paint-style getters.
    if (ctx.fillStyle !== fillStyle) ctx.fillStyle = fillStyle
    if (ctx.strokeStyle !== strokeStyle) ctx.strokeStyle = strokeStyle
  }
}
