import { atelier } from './trees/brush.js'
import { pine } from './trees/pine.js'
import { flower } from './trees/flower.js'
import { willow, bamboo } from './trees/water.js'

/** A root at (0, 0), with a natural crown around y = -200. The caller owns placement. */
export function drawTree(ctx, kind, options) {
  ctx.save()
  try {
    ctx.scale(1, -1)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    const b = atelier(ctx, kind, options)
    if (kind === 'flower') flower(b)
    else if (kind === 'willow') willow(b)
    else if (kind === 'bamboo') bamboo(b)
    else pine(b)
    b.foot()
  } finally {
    ctx.restore()
  }
}
