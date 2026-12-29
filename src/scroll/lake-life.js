import { junk } from './lake/boats.js'
import { lotus } from './lake/lotus.js'

function paint(ctx, draw, options) {
  ctx.save()
  try {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    draw(ctx, options)
  } finally {
    ctx.restore()
  }
}

/** The centre of the waterline is (0, 0). Reflections extend down by about 22 units. */
export function drawJunk(ctx, options) {
  paint(ctx, junk, options)
}

/** A small patch of lotus leaves and flowers seen from just above the waterline. */
export function drawLotus(ctx, options) {
  paint(ctx, lotus, options)
}
