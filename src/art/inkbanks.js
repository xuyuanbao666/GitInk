import { drawTree } from '../scroll/trees.js'
import { brushes } from './brush.js'
import { mix } from './palette.js'

// Work inwards from each edge. The root positions, broken ink and moss all
// follow one sampled contour, including on the tall portrait scroll.
export function inkBanks(ctx, p, g, world, season) {
  const { W, H } = g
  const h = Math.min(H * 0.235, W * 0.234)
  const unit = h / 200
  const snow = season === 3
  const stone = mix(p.leaf, p.green, snow ? 0.71 : 0.32)
  const face = snow ? p.light : mix(p.green, p.mist, 0.32)

  for (const left of [true, false]) {
    const seed = world.seed ^ (left ? 0x491e : 0xe13a)
    const { r, rand, pick, poly, path, line, oval, broken, gradient } = brushes(ctx, seed)
    const span = W * (left ? 0.239 : 0.284)
    const shelves = left
      ? [0.769, 0.788, 0.787, 0.817, 0.806, 0.825, 0.85, 0.848, 0.857]
      : [0.771, 0.753, 0.768, 0.805, 0.803, 0.844, 0.846, 0.864, 0.869]
    const high = H * Math.min(...shelves)
    const toe = H * shelves.at(-1)
    const ridge = []
    for (let i = 0; i < 8; i++) {
      const shelf = broken(
        (span * i) / 8,
        H * shelves[i],
        (span * (i + 1)) / 8,
        H * shelves[i + 1],
        5 * unit,
        4,
      )
      ridge.push(...shelf.slice(0, -1))
    }
    ridge.push([span, toe])
    ctx.save()
    try {
      if (!left) {
        ctx.translate(W, 0)
        ctx.scale(-1, 1)
      }
      const shore = broken(span, toe, 0, toe + 3 * unit, 2 * unit, 6)
      const wash = gradient(high, toe - high, [stone, p.leaf, p.deep + 'ae', stone + '96'])
      poly([...ridge, ...shore], wash)
      const reflection = gradient(toe, H * 0.024, [p.ink + '7a', p.ink + '00'])
      const wake = shore.map(([x, y]) => [x + r(-12, 3) * unit, y + (1 - x / span) * 0.035 * H])
      poly([...shore, ...wake.reverse()], reflection)

      // Drag a split brush down the rock face. The bristles stop at different
      // lengths so the wash dissolves before the signature.
      for (let i = 0; i < 46; i++) {
        const [x, y] = pick(ridge)
        const reach = Math.max(2 * unit, (toe - y + 3 * unit) * r(0.42, 1.05))
        const width = r(3, 19) * unit
        const dx = Math.min(span - x, reach * r(0.25, 1.55), W * 0.07)
        const tip = broken(x, y, x + dx, y + reach, 4 * unit, 3)
        const color = pick([p.ink, p.ink, p.deep, face])
        const fade = gradient(y, reach, [color, color + '00'])
        const flank = tip.map(([u, v], j) => [u - width * r(0.4, 1) * (1 - j / 8), v])
        poly([...tip, ...flank.reverse()], fade, r(0.26, 0.75))
        for (let j = 0; j < 5; j++) {
          const offset = r(-width, width * 0.35)
          const run = tip.slice(0, Math.floor(r(3, 10)))
          path(
            run.map(([u, v]) => [u + offset, v + r(0, 2)]),
            fade,
            r(0.5, 2) * unit,
            r(0.4, 0.95),
          )
        }
      }
      for (let i = 0; i < 100; i++) {
        const [x, y] = pick(shore)
        const v = y + r(-3, 12) * unit
        line(x - r(0, 24), v, x + r(3, 32), v, pick([p.ink, p.mist]), r(0.5, 1.5) * unit, r(0.1, 0.6))
      }

      function tree(kind, index, scale) {
        const [x, y] = ridge[index]
        ctx.save()
        try {
          ctx.translate(x, y + 6 * unit)
          ctx.scale(unit * scale, unit * scale)
          drawTree(ctx, kind, { palette: p, season, seed: seed + index, detail: 2 })
        } finally {
          ctx.restore()
        }
      }
      if (left) {
        tree('willow', 80, 0.54)
        tree('flower', 16, 1.04)
      } else {
        tree('bamboo', 70, 0.46)
        // Keep the upper sprays to the right of the distant pagoda.
        tree('pine', 8, Math.min(1.11, Math.max(W * 0.16, H * 0.138) / h))
      }

      for (let i = 0; i < 42; i++) {
        const start = Math.floor(rand() * 126)
        const patch = ridge.slice(start, start + Math.round(r(3, 13)))
        const size = unit * r(0.4, 1.55) * (1 - start / 220)
        path(patch, i % 3 ? p.ink : face, r(1, 4) * size, r(0.4, 0.94))
        if (i % 4 === 0) {
          const [x, y] = pick(patch)
          for (let j = 0; j < 8; j++) {
            const dx = r(-14, 16) * size
            const dy = r(4, 22) * size
            poly(
              [
                [x, y],
                [x + dx * 0.46, y - dy * 0.74],
                [x + dx, y - dy],
                [x + dx * 0.32, y - dy * 0.55],
              ],
              p.ink,
              r(0.5, 0.97),
            )
          }
        }
        for (let j = 0; j < 12; j++) {
          const [x, y] = pick(patch)
          const v = y + r(-5, 6) * size
          const ink = j < 9 ? p.ink : snow ? face : p.green
          oval(x + r(-5, 5) * size, v, r(1, 6) * size, r(0.6, 2.6) * size, r(-0.6, 0.4), ink, r(0.5, 1))
        }
      }
    } finally {
      ctx.restore()
    }
  }
}
