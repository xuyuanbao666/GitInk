import { drawTree } from './trees.js'
import { drawLotus } from './lake-life.js'
import { drawPlace } from './places.js'
import { brushes } from '../art/brush.js'
import { objects } from '../art/objects.js'
import { rock } from '../art/terrain.js'
import { mix } from '../art/palette.js'
import { cliff } from './paint.js'
import { clamp } from '../world.js'

function tools(ctx, p, seed, season, lit) {
  const b = brushes(ctx, seed)
  const { r, rand, pick, line, path, dot, oval, poly, gradient, broken, rect } = b
  function tree(kind, x, y, h, side = 1, detail = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale((h / 200) * side, h / 200)
    drawTree(ctx, kind, { palette: p, season, seed: Math.floor(rand() * 2147483647), detail })
    ctx.restore()
  }
  function place(kind, x, y, s = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    drawPlace(ctx, kind, { palette: p, season, seed: Math.floor(rand() * 2147483647), lit })
    ctx.restore()
  }
  // A faceted bank with a softly rounded, almost level, central building terrace.
  function island(x, y, w, h, top = 0.48, shade = 0.32) {
    const outline = [
      ...broken(x - w, y, x - w * top, y - h, h * 0.16, 5),
      ...broken(x - w * top, y - h, x + w * top, y - h, 3, 5),
      ...broken(x + w * top, y - h, x + w, y, h * 0.16, 5),
    ].map(([u, v]) => [u, Math.min(v, y)])
    const base = mix(p.pine, p.deep, 0.45),
      grass = p.snow ? p.light : mix(p.green, p.ochre, 0.42)
    poly(outline, gradient(y - h, h, [grass, p.green, base, p.char]))
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(x - w, y)
    outline.forEach((a) => ctx.lineTo(...a))
    ctx.closePath()
    ctx.clip()
    for (let i = 0; i < 50; i++) {
      const [u, v] = pick(outline),
        dx = (u - x) * r(0.13, 0.76)
      const q = broken(v, u, y, u + dx, 4.5, 4).map((a) => a.reverse())
      poly(
        [...q, [u + dx + r(5, 31), y], [u + 6, v]],
        pick([p.char, p.deep, p.blue, p.green, p.ochre]),
        r(0.13, 0.52),
      )
      path(q, p.ink, r(0.54, 1.13), r(0.3, 0.74))
    }
    for (let i = 0; i < Math.min(1480, w * 4); i++) {
      const [u, v] = pick(outline),
        s = r(v, y + 2),
        k = r(-1.1, 1.1)
      line(
        u,
        s,
        u + (u - x) * 0.045 + k,
        s + r(-1, 8),
        pick([p.pine, p.deep, p.char, p.green, p.gold, p.light]),
        r(0.61, 2),
        r(0.14, 0.56),
      )
    }
    rect(x - w, y - h * 1.4, 2 * w, h * 1.4, p.deep, shade * 0.7)
    ctx.restore()
    path(outline, p.gold, 1.34, 0.78)
    for (let j = 0; j < w * 0.53; j++) {
      const [u, v] = pick(outline)
      if (v > y - 3) continue
      const radius = r(1, 6)
      oval(u, v, radius, radius * 0.68, r(-0.52, 0.52), pick([p.green, p.leaf, p.pine, p.pine]), 0.97)
      dot(u - 0.7, v - radius * 0.43, radius * 0.53, pick([p.green, grass, p.gold]), 0.9)
    }
    for (let j = 0; j < w * 0.64; j++) {
      const dx = r(-w * 0.98, w * 0.98),
        z = r(2, 10)
      if (j % 3 === 0)
        oval(x + dx, y - z * 0.24, z, z * r(0.3, 0.56), -0.22, pick([p.char, p.deep, p.pine]))
      line(x + dx, y - r(0, 3), x + dx + r(1, 15), y - r(0, 1), p.shine, 0.73, r(0.16, 0.63))
    }
    if (p.snow) path(outline, p.light, 2.4, 0.88)
  }
  function stepway(x, y, dx, dy, count) {
    for (let j = 0; j < count; j++) {
      let px = x + (dx * j) / count,
        py = y + (dy * j) / count,
        z = 1 + j * 0.027
      const l = 12 * z
      poly(
        [
          [px - l, py],
          [px + l, py],
          [px + l + dx / count, py + dy / count],
          [px - l + dx / count, py + dy / count],
        ],
        p.char,
      )
      line(px - l, py, px + l, py, p.mist, 1.85)
      line(px - l, py + 2, px + l, py + 2, p.gold, 0.77)
      if (j % 3 === 0) {
        for (const sign of [-1, 1]) {
          const u = px + sign * l
          line(u, py, u, py - 13, p.ink, 2.5)
          dot(u, py - 13, 2.27, p.gold)
        }
      }
    }
  }
  return { b, tree, place, island, stepway }
}

export function mountains(ctx, p, seed, week, index) {
  const b = brushes(ctx, seed + 15)
  const o = objects(b, p, p.snow ? 3 : 1)
  const { r, rand, glow, rect, gradient } = b
  for (let i = 0; i < 4; i++) {
    const x = [-274, 325, -132, 58][i] + r(-53, 43)
    const h = i === 3 ? 274 + week.height * 231 + r(0, 35) : r(148, 379)
    const w = i === 3 ? 271 : r(165, 226)
    rock(
      b,
      p,
      o,
      { x, y: -h, nx: index % 2 ? 0.76 : 0.34 },
      0,
      w,
      Math.floor(rand() * 4),
      i === 3 ? 0.11 : 0.44,
      p.snow,
      i === 3,
    )
    if (i === 3 && !p.inkWash) {
      cliff(b, p, x - 55, -h * 0.81, 82, h * 0.81, 2, 0.21)
      cliff(b, p, x + 73, -h * 0.65, 103, h * 0.65, 0, 0.19)
    }
  }
  glow(0, -40, 533, 130, p.mist, 0.79)
  rect(-604, -123, 1208, 126, gradient(-123, 124, [p.mist + '00', p.mist + '60', p.mist + 'cc']))
}

export function paintBank(ctx, kind, seed, p, settings, week, lit, small = false) {
  const { b, tree, place, island, stepway } = tools(ctx, p, seed, settings.season, lit)
  const { line, glow, r, rand, pick, broken, path, oval, dot, poly } = b
  const falls = [],
    lights = []
  const winter = settings.season === 3
  function pine(x, y, h, sign = 1) {
    tree('pine', x, y, h, sign, h > 119 ? 2 : 1)
  }
  function petals(x, y, h, sign = 1) {
    tree('flower', x, y, h, sign, h > 140 ? 2 : 1)
  }
  function lamp(x, y, s = 1) {
    if (!lit) return
    line(x, y, x, y - 13 * s, p.char, 1)
    oval(x, y + 3 * s, 4 * s, 6.4 * s, 0, p.orange)
    oval(x, y + 3 * s, 2.3 * s, 5.7 * s, 0, p.shine, 0.82)
    line(x, y + 10 * s, x, y + 15 * s, p.gold, 1)
    lights.push([x, y, 15 * s])
  }
  function waterfall(x, y, w) {
    const distance = -y
    const q = broken(y, x, 0, x - 14, 5, 5).map((a) => a.reverse())
    const water = mix(p.cloud, p.inkWash ? '#eaeae5' : '#a4e5df', 0.38)
    poly(
      [...q, ...q.map(([u, v]) => [u + w * (1 + (v / -distance) * 0.42) + r(-1, 2), v]).reverse()],
      water,
      0.72,
    )
    for (let i = 0; i < 18; i++) {
      let sx = r(0, w * 1.1)
      path(
        q.map(([u, v]) => [u + sx + r(-1.7, 1), v]),
        pick(['#fffdf0', p.cloud, p.gold]),
        r(0.6, 2.2),
        r(0.27, 0.74),
      )
    }
    // Broken slabs and half-dry moss bring the water out through an overhang.
    const lip = broken(x - 28, y - 5, x + w + 26, y - 1, 7, 5)
    poly(
      [...lip, ...lip.map(([a, z]) => [a + r(-3, 3), z - r(3, 9)]).reverse()],
      mix(p.pine, p.green, 0.41),
      0.94,
    )
    path(lip, winter ? p.light : p.ink, 2.25, 0.82)
    path(
      lip.map(([a, z]) => [a, z - 2.4]),
      p.light,
      0.83,
      0.68,
    )
    for (let i = 0; i < 17; i++) {
      const a = r(0, 1),
        u = x + w * a
      const h = r(2, 10) + 27 * Math.abs(a - 0.5)
      oval(
        u,
        y - 5 + h * 0.12,
        r(3, 9),
        h * 0.32,
        r(-0.82, 0.43),
        pick([p.pine, p.deep, p.ink, p.green]),
        0.89,
      )
      dot(u - 1, y - 4, r(0.45, 2.12), winter ? p.light : p.green, 0.94)
    }
    falls.push({ xs: q, w })
    glow(x, 0, 85, 63, p.mist, 0.7)
  }
  function pinnacle(x, y, width) {
    cliff(b, p, x, y, width, -y, 1, 0)
    const edge = broken(x - width * 0.42, y, x + width * 0.42, y, 2.4, 5)
    path(edge, winter ? p.light : p.green, 7, 0.9)
    path(edge, p.gold, 1.72, 0.84)
    for (let j = 0; j < 32; j++) {
      const [u, v] = pick(edge)
      dot(u, v + r(0, 7), r(0.65, 4), pick([p.leaf, p.pine, p.green, p.ochre]))
    }
  }
  function portico(x, y, s = 1) {
    place('pavilion', x, y, s)
    lamp(x + 34 * s, y - 49 * s, s * 0.78)
  }
  if (small) {
    island(0, 0, 240, 39)
    tree('willow', -58, -31, 140, -1)
    pine(107, -29, 122, -1)
    if (kind === 'pavilion' || kind === 'gate') place('village', 11, -37, 0.63)
    else if (kind === 'summit') place('hall', 11, -35, 0.62)
    else if (kind === 'town' || kind === 'river') portico(13, -33, 0.82)
    else pine(26, -35, 100)
    petals(79, -21, 78, 1)
    petals(-133, -23, 69, -1)
    return { falls, lights }
  }
  switch (kind) {
    case 'river': {
      // Half-hidden tiled roofs on a crag above the arched bridge.
      island(169, 0, 331, 96, 0.42)
      place('village', 212, -91, 0.84)
      pine(262, -91, 151, -1)
      petals(375, -44, 134, -1)
      pine(353, -51, 106)
      island(22, 0, 210, 147, 0.33)
      tree('bamboo', -76, -106, 107, -1)
      pine(95, -122, 207, 1)
      pine(66, -133, 124, -1)
      place('pagoda', 5, -141, 1.01 + 0.083 * week.height)
      lights.push([5, -188, 55], [5, -259, 51])
      petals(-61, -108, 115, -1)
      petals(127, -61, 174, 1)
      island(145, 0, 202, 61)
      place('hall', 135, -58, 0.68)
      stepway(98, -59, -47, 57, 16)
      pine(235, -56, 106, 1)
      lamp(63, -89)
      place('bridge', -275, -0.7, 0.82)
      island(-483, 0, 100, 36)
      tree('willow', -481, -29, 124, 1)
      petals(-511, -25, 74, -1)
      break
    }
    case 'summit': {
      const y = -174 - 81 * week.height
      pinnacle(-251, y, 151)
      pinnacle(194, y, 209)
      pine(-236, y, 131, 1)
      pine(-297, y, 92, -1)
      portico(-263, y - 1, 0.77)
      place('rope', -28, y + 3, 1)
      for (let j = 0; j < 6; j++) {
        let f = (j + 0.5) / 6
        lamp(-247 + 440 * f, y + 42 * Math.sin(Math.PI * f), 0.69)
      }
      petals(256, y - 2, 108, 1)
      pine(107, y + 6, 105, -1)
      place('pagoda', 196, y + 1, 0.768)
      lights.push([195, y - 53, 49], [195, y - 113, 49])
      waterfall(126, y + 31, 13 + week.height * 11)
      pine(299, y * 0.65, 106, 1)
      pine(-302, y * 0.55, 95, -1)
      island(-274, 0, 194, 43, 0.26)
      pine(-367, -30, 86, -1)
      petals(-275, -29, 72, 1)
      island(221, 0, 223, 60, 0.41)
      place('village', 231, -54, 0.53)
      pine(232, -49, 127)
      petals(290, -50, 76)
      break
    }
    case 'gorge': {
      pinnacle(34, -323, 193)
      pinnacle(161, -241, 173)
      pine(68, -307, 142, -1)
      pine(165, -238, 90)
      pine(-25, -307, 91, -1)
      portico(34, -324, 0.85)
      waterfall(-32, -302, 27)
      waterfall(86, -214, 12)
      waterfall(115, -209, 19)
      island(-210, 0, 190, 76, 0.59)
      place('gate', -212, -68, 0.65)
      petals(-276, -65, 133, -1)
      pine(-144, -56, 149, 1)
      island(219, 0, 196, 56)
      place('hall', 209, -52, 0.68)
      tree('willow', 272, -49, 114, 1)
      break
    }
    case 'hall': {
      island(29, 0, 425, 123)
      pine(-75, -111, 207, -1)
      pine(141, -109, 165)
      place('hall', 44, -114, 1.36)
      island(-157, 0, 191, 66)
      place('gate', -161, -61, 0.76)
      petals(-236, -53, 131, -1)
      petals(298, -68, 125)
      stepway(-155, -59, 68, 58, 19)
      lamp(-235, -119)
      lamp(84, -179, 1.32)
      break
    }
    case 'gate': {
      island(0, 0, 172, 57, 0.72)
      place('gate', -4, -54, 1.13)
      place('bridge', 246, -3, 0.83)
      island(469, 0, 105, 36)
      petals(464, -29, 120, -1)
      pine(81, -46, 128)
      tree('bamboo', -78, -43, 182, -1)
      stepway(-4, -51, 72, 50, 16)
      lamp(39, -105)
      break
    }
    case 'town': {
      island(42, 0, 390, 65, 0.69)
      place('pagoda', 164, -60, 0.89)
      place('village', 31, -56, 1.26)
      island(-54, 0, 369, 22, 0.78)
      place('village', -57, -20, 0.99)
      for (let j = -3; j < 3; j++) lamp(j * 64, -43 + rand() * 8)
      tree('willow', -287, -18, 172, -1)
      petals(244, -14, 112)
      tree('willow', 98, -9, 112, 1)
      break
    }
    case 'pavilion': {
      island(0, 0, 287, 65)
      tree('willow', 124, -55, 193)
      pine(-64, -59, 246, -1)
      portico(7, -61, 1.31)
      petals(-114, -46, 142, -1)
      tree('bamboo', 93, -53, 79)
      island(-76, 0, 129, 18)
      stepway(5, -58, -63, 57, 20)
      break
    }
    default:
      island(0, 0, 252, 49)
      pine(-36, -42, 172, -1)
      petals(65, -41, 126)
  }
  return { falls, lights }
}

// Reeds, stones and lotus pads pass the near edge of the lens.
export function nearGarden(ctx, p, seed, season, variant) {
  const { b, tree, island } = tools(ctx, p, seed, season, false)
  const { line, poly, dot, r, rand, oval, pick, ctx: c } = b
  if (variant === 2 && season !== 3) {
    drawLotus(ctx, { palette: p, season, seed })
    return
  }
  island(0, 0, 265, 50)
  tree(
    variant === 0 ? 'flower' : variant === 1 ? 'bamboo' : 'pine',
    0,
    -37,
    variant === 1 ? 245 : 198,
    variant === 1 ? -1 : 1,
    2,
  )
  tree(variant === 0 ? 'pine' : 'flower', -127, -39, 126, -1)
  tree('bamboo', 117, -40, 112)
  for (let i = 0; i < 65; i++) {
    const x = r(-296, 296),
      h = r(16, 91),
      u = x + r(-23, 23)
    poly(
      [
        [x, 0],
        [x + 2, -h * 0.67],
        [u, -h],
        [x - 1, -h * 0.57],
        [x - 4, 0],
      ],
      pick([p.pine, p.char, p.green, p.ochre]),
    )
    if (i % 4 === 0) oval(u, -h, 2, 8, (u - x) * 0.016, p.gold, 0.8)
  }
}
