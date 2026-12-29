// The dry end of a brush splits into irregular fibres. Evaluate these along
// the same moving curve as its wet stroke, so the gaps stay fixed in the silk.
function fibres(p, warp, curve, spread, colour) {
  const [x, y, a, b, c, d, u, v] = curve
  const { ctx } = p
  const point = (t, j) => {
    const s = 1 - t
    const px = s * s * s * x + 3 * t * s * s * a + 3 * s * t * t * c + t * t * t * u
    const py = s * s * s * y + 3 * t * s * s * b + 3 * s * t * t * d + t * t * t * v
    return [px, warp(px, py) + j * spread * t]
  }
  ctx.save()
  ctx.fillStyle = colour
  ctx.globalAlpha *= 0.68
  ctx.beginPath()
  for (let i = 1; i < 17; i++) {
    const j = Math.sin(i * 13.1)
    const begin = 0.09 + 0.44 * Math.cos(i * 2.7) ** 2
    const end = 0.64 + 0.39 * Math.sin(i * 25.89) ** 2
    const mid = (begin + end) * 0.5
    const w = 0.13 + 0.44 * Math.cos(i * 8.31) ** 4
    const [mx, my] = point(mid, j)
    const [ex, ey] = point(end, j)
    const [bx, by] = point(begin, j)
    const cy = 2 * my - (by + ey) * 0.5
    const cx = 2 * mx - (bx + ex) * 0.5
    ctx.moveTo(bx, by)
    ctx.quadraticCurveTo(cx, cy + w, ex, ey)
    ctx.quadraticCurveTo(cx, cy - w, bx, by)
  }
  ctx.fill()
  if (spread >= 4) {
    for (let i = 0; i < 5; i++) {
      const [x, y] = point(0.82 + 0.15 * Math.sin(i * 5.1), 1.7 * Math.sin(i * 3.98))
      const size = i === 2 ? 0.8 : 0.28 + 0.17 * Math.cos(i * 3.1)
      p.dot(x, y, size * 1.65, size, colour, null, 0, -0.25)
    }
  }
  ctx.restore()
}

export function inkLocks(p) {
  const { contours, wind, tone: c, gradient: g } = p
  const ribbon = wind(-10, 138, 9, 0.24, 11)
  const r = contours(ribbon)
  r(
    'M-8-16 C-64-39-89-4-153-13 Q-125-5-108-9 C-55-14-50-30-10-13Z',
    g(-10, -16, -156, -9, '#7d261c', c.cinnabar, c.coral, '#9125148f'),
  )
  r('M-10-16 Q-34-25-63-21 M-79-18 Q-117-7-138-11', null, '#762316', 0.4)
  fibres(p, ribbon, [-20, -18, -71, -30, -95, -3, -160, -13], 2.4, c.cinnabar)
  const k = contours(wind(-10, 126, 13, 2.17, 17))
  k('M-10-17 C-39-2-76-36-122-7 Q-146 4-165 0 C-121 14-106-23-62-13 Q-29-5-10-14Z', c.cinnabar)
  k('M-30-13 C-60-14-93-27-121-7 Q-142 3-160 1', null, '#832419', 0.48)
  const top = wind(-5, 128, 9, 0.28, 14)
  const hair = contours(top)
  hair(
    'M-5-15 C-46 18-69-16-98 4 Q-115 14-144 8 C-118 22-90 10-78 12 Q-26 27-4 5Z',
    g(-22, -10, -87, 21, c.hair, c.ink, c.lapis),
  )
  hair('M-7-13 C-41 27-72-11-96 9 Q-110 16-130 16 C-99 22-93 6-58 17 Q-25 25-5 6Z', c.hair)
  hair('M-9-11 C-40 10-78-13-106 4 Q-125 15-153 3 M-14-11 Q-47 7-70-1 Q-87-4-111 8', null, c.ink, 0.52)
  hair('M-13-10 C-44 17-72-8-101 6 Q-85-1-61 6 Q-29 12-13-10Z', '#f3eddf54')
  fibres(p, top, [-12, -11, -64, 18, -91, 0, -149, 15], 5, c.ink)
  fibres(p, top, [-23, 1, -70, 16, -97, 2, -133, 14], 2, '#fcf9e2a0')
  const low = wind(-8, 112, 8.4, 1.82, 12)
  const l = contours(low)
  l(
    'M-3-8 C-23 21-72 11-88 23 Q-101 32-126 22 Q-107 38-76 28 C-47 16-24 29-3 8Z',
    g(-20, 7, -113, 27, c.hair, c.ink, c.sheen, c.ink),
  )
  l('M-9 8 C-33 33-80 11-118 37 C-86 11-36 30-9 8Z M-8 5 Q-55 28-75 20 Q-39 23-8 5Z', c.hair)
  l('M-14 9 C-39 28-66 14-94 27 Q-110 33-139 21 M-43 19 Q-55 19-75 29 Q-93 38-107 34', null, c.ink, 0.53)
  fibres(p, low, [-15, 11, -49, 25, -87, 16, -122, 33], 6, c.ink)
  fibres(p, low, [-13, 8, -56, 25, -78, 15, -110, 28], 2.15, '#eeebdd9b')
}

export function inkPin({ draw: d, tone: c, dot }) {
  d('M-14-12 Q-24-23-12-27 Q1-30-1-16 L-4-12Z', c.hair)
  d('M-15-23 Q-10-28-5-24 M-16-20 Q-11-25-4-24', null, c.sheen, 0.75)
  d('M-15-14 Q-10-19-2-18 L-1-15 Q-12-15-14-11Z', c.cinnabar)
  d('M-24-11 L8-25 L-22-10Z', c.bronze, c.hair, 0.48)
  dot(-22, -11.3, 2.6, 1.32, c.jade, c.ink, 0.52, -0.4)
  dot(-22.8, -11.8, 0.84, 0.51, c.pearl)
}

export function inkBlade(p) {
  const { ctx, draw: d, contours, wind, tone: c, gradient: g, S, t, boost, dot } = p
  const wake = wind(119, 251, 3.1, 0.59, 1)
  const air = contours(wake)
  air(
    'M159 0 Q97 15 36 11 Q-82 5-161 22 Q-85 4 31 8 Q119 9 159 0Z',
    g(-150, 0, 160, 0, '#45463600', '#5259545a', '#fffbedb0'),
  )
  air('M143 3 Q92 17 43 14 M4 12 Q-52 9-106 17', null, c.silk + '8c', 0.67)
  fibres(p, wake, [119, 7, 22, 16, -44, 1, -190, 24], 5, '#3b433f91')
  d('M-142-2 L-80-4 L123-3 L164 0 L120 3 L-82 4 L-141 2Z', c.hair, c.ink, 0.73)
  d('M-77-3 L126-2 L164 0 L105 1 L-74 1Z', c.silk)
  d('M-70 0 L96-.28 L143 .15 L92 .77Z', c.deep)
  d('M-77 3 L115 2.1 L162 0 L118 3Z', c.glint)
  d('M-140-4 L-133-4 L-133 4 L-141 4Z M-100-4 L-94-4 L-94 4 L-100 4Z', c.lapis, c.ink, 0.71)
  d('M-130-2 L-126 2 M-124-2 L-120 2 M-118-2 L-114 2 M-112-2 L-108 2 M-106-2 L-102 2', null, c.deep, 1)
  d('M-98 0 Q-85-7-86-17 Q-82-7-68-3 L-57 0 L-68 3 Q-82 7-86 17 Q-85 7-98 0Z', c.ink, c.hair, 0.8)
  d('M-86-13 Q-83-4-70-2 M-86 12 Q-85 4-75 2', null, c.shade, 0.6)
  dot(-86, 0, 4, 4, c.jade, c.deep, 0.62)
  dot(-86, 0, 1.31, 1.31, c.hair)
  const tassel = wind(-140, 72, 6.4, 1, 7)
  const a = contours(tassel)
  a('M-141-1 Q-152-6-161 6 M-140 1 Q-149-1-161 6', null, c.cinnabar, 0.95)
  a('M-162 4 C-176 15-191 4-219 15 Q-193 11-186 14 Q-175 17-160 8Z', c.cinnabar)
  fibres(p, tassel, [-161, 6, -178, 18, -195, 5, -222, 17], 4, c.cinnabar)
  a('M-164 3 L-157 3 L-159 10 L-165 10Z', c.ink)
  ctx.save()
  ctx.globalAlpha *= 0.25 + 0.34 * boost
  for (let i = 0; i < 8; i++) {
    const u = (((i * 0.387 + t * 0.34) % 1) + 1) % 1
    const x = 139 - 298 * u
    const y = wake(x, 7 + u * (6 + 7 * S(i * 13 + t * 2.4)))
    const size = S(Math.PI * u) * (0.5 + (i % 3) * 0.39)
    dot(x, y, size * 1.67, size * 0.79, i % 2 ? c.ink : c.silk)
  }
  ctx.restore()
}

export function inkSkirt(p) {
  const { draw: d, contours, wind, tone: c, gradient: g } = p
  d(
    'M-23-62 L-5-46 L-18-14 Q-14-9-5-9 L-3-12 Q-1-7-5-4 L-30-4 L-29-13Z M7-59 L28-43 L27-14 Q30-9 38-12 Q42-11 38-5 L15-4 Q18-24 7-37Z',
    c.hair,
    c.ink,
    0.86,
  )
  d('M-28-6 L-8-6 L-3-9 M17-6 L34-6 L39-9 M-27-17 L-20-15 M19-16 L26-14', null, c.deep, 0.88)
  const back = wind(-7, 127, 8.7, 0.49, 18)
  const b = contours(back)
  b(
    'M-12-93 Q-37-61-75-63 Q-109-59-122-44 L-149-43 C-88-40-96-14-28-23 Q4-13 21-27 L11-90Z',
    g(-54, -80, -59, -19, c.lapis, c.deep, c.ink, c.lapis),
    c.ink,
    0.82,
  )
  b('M-146-43 Q-84-45-70-35 Q-43-26-26-46 Q-42-20-96-37Z M-111-32 Q-81-20-54-30 Q-77-16-111-32Z', c.ink)
  fibres(p, back, [-19, -78, -50, -33, -107, -52, -153, -41], 5.3, c.ink)
  fibres(p, back, [-24, -55, -64, -31, -102, -49, -133, -40], 2.5, c.glint)
  d(
    'M-5-91 L11-95 Q26-71 27-54 Q28-36 39-25 L28-20 Q17-13 6-24 L-9-25Z',
    g(9, -35, 33, -43, c.deep, c.shade, c.silk, c.pearl),
    c.ink,
    1,
  )
  d('M14-82 Q21-65 22-44 L29-29 Q20-41 20-54Z M9-68 Q11-32 19-24 Q8-31 9-68Z', c.deep)
  d('M37-26 Q29-26 25-22 L16-21 Q23-17 37-26Z M22-72 Q28-64 26-56 L25-60Z', c.ink)
  const side = wind(-6, 114, 5.9, 0.86, 13)
  const k = contours(side)
  k(
    'M-12-96 Q-37-65-76-57 Q-96-54-123-36 Q-110-39-96-35 C-65-30-27-25 6-60 L9-93Z',
    g(-61, -68, -56, -32, c.shade, c.pearl, c.silk, c.shade),
    c.ink,
    0.86,
  )
  k('M-14-86 Q-36-53-73-48 L-60-53 Q-42-57-14-86Z M-102-39 C-81-51-48-45-22-71 Q-37-49-77-44Z', c.deep)
  k(
    'M-120-37 Q-84-43-64-33 Q-82-37-97-36Z M-89-51 L-108-44 L-98-46Z M-34-76 Q-54-64-66-61 L-50-66Z',
    c.ink,
  )
  fibres(p, side, [-17, -81, -48, -46, -69, -57, -117, -37], 2.9, c.deep)
  const front = wind(-3, 75, 5.1, 1.25, 9)
  const r = contours(front)
  r(
    'M-11-94 Q-10-71-32-50 Q-61-25-82-23 C-49-10-46-27-22-21 Q-6-15 12-30 Q17-54 8-93Z',
    g(-38, -61, 0, -22, c.shade, c.pearl, c.silk, c.pearl, c.shade),
    c.ink,
    0.87,
  )
  r(
    'M-13-76 Q-22-46-64-26 Q-43-39-32-51Z M3-82 Q-4-45-34-29 Q-11-34 3-82Z M6-50 Q3-40-14-29 Q2-34 6-50Z',
    c.shade,
  )
  r('M-6-83 C-15-43-40-39-58-26 Q-20-42-12-59Z M9-74 Q12-42-9-27 Q14-35 9-74Z', c.deep)
  r(
    'M-5-84 Q-14-56-21-54 L-14-64Z M-75-22 Q-63-17-40-23 Q-52-16-75-22Z M-34-23 Q-25-23-18-20 Q-10-15 9-28 Q-6-19-17-22Z',
    c.ink,
  )
  r('M-9-74 Q-13-51-39-36 M-41-35 L-53-29 M4-70 Q2-49-11-39', null, c.lapis, 0.57)
  fibres(p, front, [-5, -79, -18, -39, -46, -32, -69, -23], 2.25, c.lapis)
  fibres(p, front, [4, -80, 2, -45, -13, -30, -47, -24], 2.26, c.deep)
  const ties = wind(-6, 123, 8, 0.47, 17)
  const a = contours(ties)
  a(
    'M-7-97 C-41-72-54-79-79-73 Q-109-62-142-69 Q-123-62-109-64 C-71-75-56-57-7-92Z',
    g(-15, -89, -130, -68, '#70251e', c.cinnabar, c.coral, c.cinnabar),
  )
  a('M-14-91 C-45-69-63-77-86-70 M-96-67 Q-120-62-153-71', null, '#7f281a', 0.72)
  fibres(p, ties, [-14, -89, -68, -61, -79, -77, -144, -65], 2, c.cinnabar)
}

export function inkSash(p) {
  const { draw: d, tone: c, dot, wind, contours } = p
  d('M-15-103 Q-3-97 15-102 L15-92 Q2-87-16-94Z', c.ink, c.hair, 0.85)
  d('M-15-99 Q0-94 15-99 Q6-93-16-97Z M-18-97 L-27-99 Q-26-104-14-99 L-10-95 L-20-87Z', c.cinnabar)
  d('M-15-102 Q-6-99 8-101 M1-91 L12-93', null, c.deep, 0.7)
  const f = wind(0, 39, 2.7, 0.71, 5)
  const a = contours(f)
  a('M2-93 Q-4-78-21-75 M8-93 Q-2-75-18-72', null, c.ink, 0.75)
  a('M-22-74 Q-28-66-40-63 Q-25-65-21-70Z', c.cinnabar)
  const y = f(-19, -73)
  dot(-19, y, 4.3, 4.4, c.jade, c.ink, 0.64)
  dot(-19, y, 1.45, 1.45, c.pearl)
  d('M-1-98 L7-98 L7-93 L-1-93Z', c.deep, c.hair, 0.73)
}

export function inkShawl(p) {
  const { tone: c, wind, contours, gradient: g } = p
  const f = wind(-9, 163, 9, 1.2, 15)
  const r = contours(f)
  r(
    'M-7-141 C-28-121-47-144-73-119 Q-108-87-133-103 C-157-110-166-86-192-96 Q-174-84-152-96 Q-142-99-124-93 C-67-79-85-127-38-126 Q-15-120-7-141Z',
    g(-12, -125, -180, -99, c.lapis, c.deep, c.ink, c.lapis + 'ad'),
  )
  r(
    'M-9-138 C-30-118-48-147-79-116 Q-107-87-135-105 Q-141-108-154-103 M-186-94 Q-172-87-153-94 Q-136-101-117-92',
    null,
    c.ink,
    0.77,
  )
  fibres(p, f, [-83, -110, -122, -78, -144, -108, -196, -91], 4.8, c.ink)
  fibres(p, f, [-92, -106, -114, -86, -143, -108, -181, -92], 3, c.silk)
  const s = contours(wind(-12, 147, 6.4, 0.41, 10))
  s(
    'M-9-143 C-34-124-50-149-76-126 Q-117-86-162-114 Q-117-82-74-121 C-52-145-31-117-9-143Z',
    c.pearl,
    c.lapis,
    0.5,
  )
}
