import { press, hasInk } from '../art/impressions.js'
import { summits } from '../art/song.js'
import { brushes } from '../art/brush.js'
import { random } from '../world.js'
import { drawPlace } from './places.js'
import { drawTree } from './trees.js'

export function inkRange(ctx, g, world, pos, level) {
  const { W, H, lake, p } = g
  const width = Math.max(W, H * 0.98, 1360) * (level === 0 ? 1.11 : 1.26)
  const height = H * (level === 0 ? 0.366 : 0.24)
  const line = lake - H * (level === 0 ? 0.163 : 0.052)
  const origin = W * 0.503 - pos * (level === 0 ? 0.048 : 0.099)
  const from = Math.floor(-origin / width - 0.5)
  const last = Math.ceil((W - origin) / width + 0.5)
  for (let k = from; k <= last; k++) {
    const x = origin + k * width
    if (x + width / 2 < -1 || x - width / 2 > W + 1) continue
    press(
      ctx,
      level === 0 ? 'far' : 'rain',
      x,
      line,
      width + 1,
      height,
      level === 0 ? 0.41 : 0.29,
      k % 2 === 1 || k % 2 === -1,
    )
  }
}

export function inkRidge(ctx, p, seed, week, index) {
  const b = brushes(ctx, seed ^ 4012),
    rng = random(seed ^ 44805)
  const roll = hasInk('valleys') ? summits : ['needle', 'curling', 'crown']
  const x = 61 + 34 * (rng() - 0.5),
    h = 242 + week.height * 305
  const a = (index * 5 + Math.floor(rng() * 4)) % roll.length
  const d = p.snow ? 0.8 : 1
  const height = 158 + 141 * rng()
  press(ctx, roll[(a + 1) % roll.length], -282, -height, 328, height * 1.16, 0.36, index % 2 === 1)
  press(ctx, roll[(a + 2) % roll.length], 307, -height * 1.1, 344, height * 1.34, 0.48, index % 2 === 0)
  b.glow(x, -128, 467, 129, p.mist, 0.53)
  const main =
    hasInk('ranges') && p.month && index % 3 !== 1
      ? p.range === 'alpine'
        ? 'alpine'
        : week.streak >= 4
          ? 'cascade'
          : p.range === 'pinnacle'
            ? roll[a]
            : p.range
      : roll[a]
  const wide = ['alpine', 'cascade', 'karst', 'woods'].includes(main)
  press(
    ctx,
    main,
    x,
    -h,
    h * (wide ? 1.43 : 0.72 + 0.17 * rng()),
    h * (main === 'woods' ? 1.24 : 1.069),
    0.77 * d,
    index % 2 === 0,
  )
  const shoulder = h * (0.54 + 0.27 * rng()),
    u = index % 2 ? 203 : -162
  b.glow(u, -shoulder * 0.61, 193, 129, p.mist, 0.34)
  press(
    ctx,
    roll[(a + 3) % roll.length],
    u,
    -shoulder,
    shoulder * 0.93,
    shoulder * 1.12,
    0.64 * d,
    index % 3 === 1,
  )
  b.glow(0, -39, 573, 109, p.mist, 0.92)
}

// Keep painting coordinates in a single place. Lights are attached to windows,
// the stream follows its own fall line, and the bridge remains open to the sky.
const arrangements = {
  river: ['gate', 774, 490, 3],
  summit: ['summit', 1028, 650, -14],
  gorge: ['gorge', 1048, 610, 56],
  town: ['village', 893, 526, -11],
  hall: ['temple', 805, 515, 3],
  pavilion: ['pavilion', 756, 509, 52],
  gate: ['temple', 625, 400, 242],
  quiet: ['pine', 605, 449, 22],
}
const windows = {
  gate: [
    [582, 93, 1],
    [583, 132, 1],
    [585, 172, 1],
    [584, 208, 1],
    [585, 247, 1],
    [585, 279, 1],
    [587, 314, 1],
    [470, 317, 1],
    [640, 311, 1],
  ],
  temple: [
    [331, 777, 1.35],
    [260, 776, 1.06],
    [592, 802, 1.3],
  ],
  village: [
    [1018, 350, 1.5],
    [1146, 365, 1.7],
    [1220, 318, 1.4],
    [1340, 368, 1.4],
    [1442, 400, 1.2],
    [1055, 388, 1],
    [1145, 413, 1],
  ],
  summit: [
    [967, 62, 1.2],
    [967, 96, 1],
    [160, 225, 1.35],
  ],
  gorge: [
    [158, 1320, 0.7],
    [271, 1321, 0.84],
  ],
  pavilion: [
    [891, 908, 1.04],
    [967, 908, 1],
    [1171, 843, 1.3],
  ],
}
const floorPoint = {
  gate: [584, 449],
  temple: [358, 960],
  summit: [574, 646],
  gorge: [629, 1355],
  village: [1150, 448],
  pavilion: [1132, 963],
}
const extent = {
  gate: [760, 492],
  temple: [761, 510],
  summit: [1122, 694],
  gorge: [1122, 695],
  village: [770, 492],
  pavilion: [771, 510],
}
const lamps = [
  [325, 322],
  [378, 332],
  [433, 336],
  [489, 335],
  [548, 324],
  [602, 310],
  [658, 286],
]
export function inkSettlement(ctx, kind, seed, p, season, week, lit, small) {
  const b = brushes(ctx, seed)
  const { r, rand, rect, oval, glow, path, line, dot } = b
  const lights = [],
    falls = []
  const n = p.night
  if (small) {
    const selected = ['pavilion', 'village', 'reed', 'pine', 'bamboo'][seed % 5]
    const width = selected === 'pine' ? 285 : 387
    glow(0, -46, 302, 93, p.mist, 0.67)
    const side = selected === 'pine' || selected === 'bamboo'
    press(ctx, selected, side ? -125 : 0, 1, width, side ? 173 : width * 0.52, 0.76, false)
    return { lights, falls }
  }
  const [print, w, h0, anchor] = arrangements[kind]
  const height = h0 * (0.91 + 0.115 * week.height)
  const y = 0
  glow(110, -138, 519, 220, p.mist, 0.46)
  glow(-128, -84, 430, 136, p.mist, 0.56)
  if (kind === 'town') press(ctx, 'rain', -33, -28, 1040, 283, 0.57)
  if (kind === 'gorge') press(ctx, 'rain', 0, -68, 1174, 381, 0.42)
  if (kind === 'summit') press(ctx, 'far', -213, -158, 799, 318, 0.37)
  if (kind === 'river') press(ctx, 'reed', 69, -11, 266, 97, 0.8)
  // Reserve enough white under the walls to hold the rice-paper highlights.
  if (floorPoint[print]) {
    const [u, v] = floorPoint[print]
    const [sw, sh] = extent[print]
    const dx = (a) => anchor + ((a - u) * w) / sw
    const dy = (a) => y + ((a - v) * height) / sh
    if (kind === 'river') {
      for (const row of [160, 237, 306]) glow(anchor, dy(row), 86, 87, p.mist, 0.83)
    } else if (kind === 'town') glow(0, -145, 450, 165, p.mist, 0.85)
    if (kind === 'summit') {
      glow(dx(966), dy(84), 96, 70, p.mist, 0.88)
      glow(dx(169), dy(207), 86, 58, p.mist, 0.72)
    }
    if (kind === 'gorge') glow(dx(718), dy(1148), 76, 249, p.mist, 0.96)
    press(ctx, print, anchor, y, w, height, 0.99)
    if (lit) {
      for (const [a, c, f] of windows[print] || []) {
        const x = dx(a),
          v = dy(c),
          z = (f * w) / sw
        if (n > 0.12) {
          glow(x, v, 26 * z, 16 * z, '#ffb963', 0.42 * n)
          for (let k = -1; k < 2; k++) {
            rect(x + (k * 4.8 - 1.8) * z, v - 3 * z, 3.2 * z, 6.5 * z, '#ffca72', 0.91 * n)
            rect(x + (k * 4.8 - 1.1) * z, v - 0.4 * z, 2.1 * z, 2.8 * z, '#fff0ad', 0.76 * n)
          }
        }
        lights.push([x, v, 15 * z])
      }
      if (kind === 'summit') {
        for (let [u, v] of lamps) {
          const x = dx(u),
            y = dy(v)
          line(x, y, x, y + 10, p.ink, 1.15)
          oval(x, y + 10, 3.9, 5.9, 0, '#b5321d')
          oval(x, y + 10, 2.2, 4.4, 0, '#ffdf87', 0.29 + 0.69 * n)
          line(x, y + 15, x, y + 19, p.gold, 0.88, 0.8)
          lights.push([x, y + 9, 21])
        }
      }
    }
    if (kind === 'gorge') {
      const pathPoints = [
        [696, 944],
        [688, 1009],
        [681, 1080],
        [680, 1167],
        [677, 1257],
        [667, 1354],
      ]
      const xs = pathPoints.map(([x, y]) => [dx(x), dy(y)])
      falls.push({ xs, w: dx(775) - dx(700) })
    }
  } else press(ctx, print, anchor - w * 0.34, y, w, height, 1)
  if (kind === 'gate') {
    press(ctx, 'reed', -218, 2, 430, 149, 0.79, true)
    press(ctx, 'pine', -339, -49, 285, 240, 0.91)
    ctx.save()
    ctx.translate(-189, -36)
    ctx.scale(1.17, 1.17)
    drawPlace(ctx, 'gate', { palette: p, season, lit, seed })
    ctx.restore()
    press(ctx, 'reed', -142, 4, 221, 55, 0.95)
  }
  if (kind === 'river' || kind === 'hall' || kind === 'pavilion') {
    const px = kind === 'river' ? 78 : kind === 'pavilion' ? -162 : 210
    ctx.save()
    ctx.translate(px, -23)
    ctx.scale(0.58, 0.58)
    drawTree(ctx, season === 1 ? 'willow' : 'flower', { palette: p, season, seed, detail: 1 })
    ctx.restore()
  }
  // Small, dry flicks where a wash runs out at the waterline.
  for (let i = 0; i < 112; i++) {
    const px = r(-392, 312),
      py = r(-1, 10)
    const lw = r(0.32, 1.18)
    line(px, py, px + r(6, 58), py + r(-0.45, 0.3), rand() > 0.42 ? p.ink : p.mist, lw, r(0.055, 0.3))
  }
  return { lights, falls }
}

export function crossingReeds(ctx, p, seed, season, index) {
  const type = index % 4
  const b = brushes(ctx, seed)
  const { glow, line, dot, rand, r } = b
  if (p.motif && (type === 0 || type === 3)) {
    if (press(ctx, p.motif, -239, 0, 540, 354, 0.97, false)) return true
  }
  if (type === 2) return false
  const part =
    type === 0 ? (season === 0 || season === 3 ? 'plum' : 'pine') : type === 1 ? 'bamboo' : 'reed'
  const high = part === 'plum' || part === 'pine' ? 350 : 318
  press(ctx, part, -268, 0, 460, high, 0.97, part === 'plum')
  press(ctx, 'reed', 55, 4, 450, 148, 0.96, false)
  for (let k = 0; k < 62; k++) {
    const x = r(-224, 142),
      y = r(-22, 7)
    b.oval(x, y, r(3, 26), r(1, 6), r(-0.43, 0.28), p.char, r(0.25, 0.66))
  }
  return true
}
