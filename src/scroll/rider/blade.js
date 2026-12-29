import { limit } from './pen.js'

function tassel(p) {
  const { draw: d, contours, wind, gradient: g, tone: c, dot, ctx, S, t, boost } = p
  d('M-137-2 C-149-4-151 4-144 5 Q-139 5-137 1', null, c.bronze, 1.66)
  d('M-137-2 C-149-4-151 4-144 5 Q-139 5-137 1', null, c.glint, 0.78)
  ctx.save()
  ctx.translate(-146, 3)
  ctx.rotate(-0.17 - 0.097 * S(t * 3.26) + boost * 0.131)
  d('M2-1 Q-7-3-14 3 Q-18 7-25 6 Q-15 9-10 4 Q-5 1 1 2Z', c.cinnabar, c.bronze, 0.5)
  d('M0 0 Q-5-1-11 4 Q-19 8-23 7', null, c.coral, 0.51)
  dot(-16, 6, 3.2, 3.1, c.jade, c.leaf, 1.07)
  dot(-15.4, 5.31, 0.94, 0.71, c.glint)
  d('M-20 4 Q-25 4-29 2 L-29 11 L-19 8Z', c.leaf, c.bronze, 0.82)
  d('M-24 4 L-24 9 M-27 3 L-27 10', null, c.glint, 1.09)
  const plume = contours(wind(-27, 42, 6, 0.38, 8))
  plume(
    'M-28 2 Q-34 0-44 4 Q-56 10-71 5 Q-58 15-46 11 C-37 8-36 14-28 10Z',
    g(-28, 9, -65, 6, '#a4201b', c.cinnabar, c.coral, c.cinnabar),
  )
  plume('M-28 2 C-43-3-54 12-66 4 M-27 10 C-37 15-44 9-54 14 Q-61 16-77 9', null, '#a52819', 0.78)
  plume('M-28 4 Q-37 3-43 6 Q-57 13-73 4 Q-57 15-44 8 Q-37 6-28 5Z', c.coral)
  plume('M-28 6 C-39 4-52 16-69 9 M-28 9 Q-36 13-49 9', null, c.glint, 0.54)
  plume('M-28 3 C-42-4-50 8-72 2 M-28 9 Q-53 15-66 16', null, c.cinnabar, 0.42)
  ctx.restore()
}

function jewel(p, x, r) {
  const { tone: c, dot, glow } = p
  dot(x, 0, r * 1.38, r * 1.15, '#113849', c.glint, 0.92)
  dot(x, 0, r, r * 0.86, '#35bcae', c.bronze, 0.62)
  dot(x + r * 0.2, -r * 0.27, r * 0.5, r * 0.38, '#bafff4')
  dot(x + r * 0.31, -r * 0.23, r * 0.28, r * 0.19, '#ffffe9')
  glow(x, 0, r * 2.4, r * 2.2, '#75ece8', 0.58)
}

function guard(p) {
  const { ctx, draw: d, gradient: g, tone: c } = p
  const gold = g(-94, -2, -66, -13, c.bronze, c.glint, c.leaf, c.glint, c.bronze)
  for (const sign of [-1, 1]) {
    ctx.save()
    ctx.scale(1, sign)
    d(
      'M-103 0 C-92-3-95-12-88-16 Q-82-19-79-17 Q-85-16-85-12 C-82-7-75-4-61-3 L-62 0Z',
      gold,
      c.ink,
      0.82,
    )
    d('M-95 0 C-91-3-91-11-86-13 Q-89-6-71-4 Q-82-3-87 0Z', c.lapis, c.bronze, 0.42)
    d('M-88-3 Q-91-9-88-11 Q-88-6-76-4 L-82-4Z', c.jade)
    d(
      'M-89-13 C-86-18-80-16-74-12 Q-80-13-83-11 Q-76-6-68-7 C-62-8-62-14-57-13 Q-61-13-62-9 C-66-2-77-4-86-8Z',
      gold,
      c.bronze,
      0.58,
    )
    d('M-87-13 Q-80-18-68-11 C-79-15-79-12-84-10Z', c.leaf, c.bronze, 0.47)
    d('M-80-10 Q-71-5-66-9 L-64-8 Q-69-4-78-7Z', c.glint)
    d('M-93-5 Q-102-11-99-14 Q-99-11-95-11 L-90-9Z', gold, c.ink, 0.62)
    d('M-85-.43 Q-73-6.8-65-5.3 L-49-1.6 L-38 0Z', c.lapis, c.leaf, 0.78)
    d('M-82 0 L-66-4 L-54-1.6 L-44 0Z', '#4de2d1')
    d('M-80 0 Q-63-4-59-.1Z', c.glint)
    ctx.restore()
  }
  d('M-99-.11 L-89-9 L-77 0 L-89 9Z', gold, c.bronze, 0.79)
  jewel(p, -88.7, 5.59)
}

export function blade(p) {
  const { ctx, draw: d, glow, gradient: g, tone: c, S, t, boost, night, climb } = p
  glow(15, 1, 181, 18, '#64faeb', 0.4 + night * 0.24 + boost * 0.2)
  glow(48, 1, 126, 7, '#c7fffd', 0.95)
  tassel(p)
  d('M-137-3 L-94-4 L-94 4 L-137 3Z', g(-134, -3, -134, 3, '#071e2e', c.jade, c.ink), c.ink, 0.94)
  for (let i = 0; i < 6; i++) {
    const x = -133 + i * 5.42
    ctx.save()
    ctx.translate(x, 0)
    d('M0-3.5 L6.2 3.4 M6.2-3.4 L0 3.39', null, c.leaf, 0.71)
    d('M.64-3.5 L6.8 3.4', null, c.glint, 0.36)
    ctx.restore()
  }
  d(
    'M-142 0 L-138-5 L-130-5 L-128 0 L-130 5 L-138 5Z',
    g(-133, -5, -133, 5, c.bronze, c.glint, c.leaf, c.bronze),
    c.ink,
    0.92,
  )
  jewel(p, -136, 2.63)
  d('M-101-5 L-97-5 L-97 5 L-101 5Z', c.leaf, c.bronze, 0.54)
  d(
    'M-89-4 L-68-5 L81-3.9 L127-3.43 L162 0 L127 3.43 L80 4 L-69 5 L-89 3Z',
    g(-16, -5, -16, 5, '#214351', '#f5fffa', '#71c9cf', '#b5ede8', '#e6f8ef', '#56899a'),
    c.ink,
    0.91,
  )
  d('M-81-1 L-41-2.38 L122-1.84 L162 0 L119 1.3 L-54 2.2Z', c.lapis)
  d('M-69-.2 L97-.706 L151 0 L116 .57 L-63 .88Z', '#80fff2')
  d('M-67-4 L116-3.13 L162 0', null, '#fff7d7', 0.86)
  d('M-70 4.3 L104 3.1 L131 2.62 L162 0', null, '#ecffff', 1.15)
  d('M60 0 L89-2 L123 0 L89 2Z', c.leaf, c.bronze, 0.52)
  d('M71 0 L89-1.31 L106 0 L89 1.25Z', c.lapis)
  d('M83 0 L89-1 L95 0 L89 1Z', '#affff0')
  d('M-31 0 L-11-1.63 L-2 0 L-11 1.63Z', c.glint)
  d('M-42-3.31 L75-3.18 L121-2.63 M-43 3.6 L100 2.78', null, '#faffff', 0.57)
  d('M40-.24 L45-1.21 L50-.24 L45 .81Z M52-.23 L55-1.28 L58-.24 L55 .78Z', c.glint, c.bronze, 0.23)
  guard(p)
  // Drawing in the local blade frame keeps its highlight on the cutting edge.
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const flash = limit(0.37 + 0.16 * S(3.13 * t) + 0.22 * night + 0.31 * boost)
  glow(156, 0.36, 23, 13, '#9bfff4', flash * 0.66)
  glow(154, 0, 34, 2.95, '#bcffff', flash)
  glow(-88.8, 0, 17, 5.4, '#54e2e1', flash * 0.52)
  const x = 148 + 7.4 * S(1.73 * t)
  ctx.translate(x, 0)
  ctx.scale(0.84 + 0.16 * S(4.22 * t), 0.8 + 0.37 * boost)
  d('M-16 0 Q-1-1-1-2 L1-8 L.69-1 L11 0 L1 1 L-2.1 8 L-1 1Z', '#dbfff9')
  ctx.restore()

  const vapor = p.contours(p.wind(113, 241, 2.31, 1.8, 1))
  ctx.save()
  ctx.globalAlpha *= 0.62 + 0.2 * night
  vapor(
    'M161 1 Q118 4 87 10 C58 16 19 8-26 11 Q-86 14-147 24 Q-81 12-45 11 C28 6 39 15 85 9Z',
    '#a3fff8',
  )
  vapor('M137 2 Q107 18 51 14 Q-51 11-103 24 M-40 6 Q-88 5-153 14', null, '#f8f9d7', 0.78)
  vapor('M90-4 Q113-8 141-3 M-117 9 Q-138 14-172 11', null, '#ffe0a0', 0.66)
  for (let i = 0; i < 13; i++) {
    const u = (((i * 0.376 + t * 0.37) % 1) + 1) % 1
    const x = 143 - 290 * u,
      y = 6 + u * (8 + 6.5 * S(i * 17 + t * 2.13) + climb * 4)
    const r = Math.sin(Math.PI * u) * (0.48 + 0.46 * (i % 3) + boost * 0.46)
    p.dot(x, y, r * 1.36, r, i % 2 ? '#fdf2ab' : '#abfff2')
  }
  ctx.restore()
}
