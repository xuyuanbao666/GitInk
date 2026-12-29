import { inkRidge, inkRange, inkSettlement, crossingReeds } from './handscroll.js'
import { warmInk, hasInk } from '../art/impressions.js'
import { clamp } from '../world.js'
import { mix } from '../art/palette.js'
import { brushes } from '../art/brush.js'
import { Atlas, sheet } from './atlas.js'
import { chapterKind, journey, SPACING, wrap } from './journey.js'
import { pigment, paperKey, silk, atmosphere, distantRange, air } from './paint.js'
import { mountains, paintBank, nearGarden } from './banks.js'
import { birds, water, cascade, wind } from './river.js'
import { traveler } from './wake.js'

function frameSpace(width, height, state, settings, world) {
  const ratio = width / height
  const W = clamp(900 * ratio, 658, 2700),
    H = W / ratio
  const skinny = ratio < 0.93,
    z = clamp(W / 1400, 0.78, 1.21)
  const sunX = W * ((skinny ? 0.53 : 0.492) + ((world.scene?.sunlight ?? 0.5) - 0.5) * 0.42)
  const phase = ((settings.hour - 6) * Math.PI) / 12
  const rise = Math.max(0, Math.min(1, Math.abs(Math.sin(phase))))
  const lake = H * (skinny ? 0.692 : 0.733) - (state.y - 0.6) * H * 0.063
  const sunY = H * (0.267 - rise * 0.09)
  const sunR = skinny ? W * 0.089 : Math.min(H * 0.071, W * 0.082)
  return { W, H, lake, skinny, z, sunX, sunY, sunR, p: pigment(settings, world) }
}

// A handscroll is an open strip. Whole numbered panels are positioned in camera
// coordinates, so the last week connects to the first without a visual cut.
function panels(camera, anchor, step, radius, W, visit) {
  const a = Math.floor((camera - anchor - radius) / step),
    b = Math.ceil((camera + W - anchor + radius) / step)
  for (let i = a; i <= b; i++) {
    const x = anchor + i * step - camera
    if (x + radius < 0 || x - radius > W) continue
    visit(i, x)
  }
}
function range(ctx, atlas, g, world, pos, key, level) {
  if (g.p.inkWash && hasInk('mists')) return inkRange(ctx, g, world, pos, level)
  const { W, H, lake, p } = g
  const { c } = atlas.get(
    'range' + key + level,
    2280,
    552,
    (cc) => distantRange(cc, p, world.seed + level * 14497, level),
    0.72,
  )
  const n = level === 0 ? 0.063 : 0.132,
    width = 2280 * (g.skinny ? 0.71 : 1)
  const shift = wrap(pos * n + level * 1072, width)
  const size = ((level ? 0.99 : 1.046) * H) / 900
  const top = lake - size * (level ? 568 : 638)
  for (let x = -shift; x < W; x += width) ctx.drawImage(c, x, top, width + 0.58, 552 * size)
}
function skyline(ctx, atlas, g, world, settings, pos, key) {
  const { W, H, lake, skinny, p } = g
  const n = world.peaks.length
  const u = skinny ? 0.72 : 1
  const step = SPACING * 0.426 * u
  const anchor = W * (skinny ? 0.79 : 0.734)
  panels(pos * 0.426 * u, anchor, step, 655 * u, W, (i, x) => {
    const idx = wrap(i, n),
      week = world.peaks[idx]
    const seed = world.seed + idx * 3037 + 33
    const { c } = atlas.get(
      'peak' + key + '_' + idx,
      1300,
      664,
      (cc) => {
        cc.save()
        cc.translate(650, 648)
        if (p.inkWash && hasInk('crags')) inkRidge(cc, p, seed, week, idx)
        else mountains(cc, p, seed, week, idx)
        cc.restore()
        cc.globalCompositeOperation = 'destination-in'
        const e = cc.createLinearGradient(0, 0, 1300, 0)
        for (const [t, alpha] of [
          [0, 0],
          [0.16, 1],
          [0.84, 1],
          [1, 0],
        ])
          e.addColorStop(t, 'rgba(0,0,0,' + alpha + ')')
        cc.fillStyle = e
        cc.fillRect(0, 0, 1300, 664)
      },
      0.91,
    )
    const stretch = (H / 900) * (skinny ? 0.84 : 0.928)
    ctx.globalAlpha = p.inkWash ? 0.87 : 0.83
    ctx.drawImage(c, x - 650 * u, lake - stretch * 648, 1300 * u, 664 * stretch)
    ctx.globalAlpha = 1
  })
  const b = brushes(ctx, world.seed + 234)
  b.rect(
    0,
    lake - H * 0.225,
    W,
    H * 0.25,
    b.gradient(lake - H * 0.225, H * 0.25, [p.mist + '00', p.mist + '21', p.mist + '93', p.mist + 'fd']),
  )
}
function settlements(ctx, atlas, g, world, settings, pos, key, t) {
  const { W, H, lake, skinny, z, p } = g
  const u = skinny ? 0.77 : clamp(W / 1600, 0.84, 1.26)
  const width = SPACING * u
  const origin = W * (skinny ? 0.821 : 0.805)
  const density = p.night
  for (let i = 0; i < 2; i++) {
    const small = i === 0
    const anchor = origin - (small ? width * 0.508 : 0)
    const rate = u
    const s = small ? z * 0.71 : Math.min(H / 900, clamp(z, skinny ? 0.76 : 0.82, 1.08))
    const drawWidth = small ? 660 : 1260,
      drawHeight = small ? 350 : 730
    panels(pos * rate, anchor, width, (drawWidth * s) / 2 + (small ? 0 : W * 0.11), W, (line, x) => {
      const idx = wrap(line, world.peaks.length)
      const seed = world.seed + idx * 3133 + (small ? 121 : 777)
      const kind = chapterKind(world, idx)
      let y = lake - 1
      const { c, meta } = atlas.get(
        (small ? 'port' : 'island') + key + '_' + idx,
        drawWidth,
        drawHeight,
        (cc) => {
          cc.translate(drawWidth / 2, drawHeight - 12)
          if (p.inkWash && hasInk('banks') && hasInk('groves') && hasInk('falls') && hasInk('mists'))
            return inkSettlement(
              cc,
              kind,
              seed,
              p,
              settings.season,
              world.peaks[idx],
              world.knownReleases > 0 || p.night > 0.51,
              small,
            )
          return paintBank(
            cc,
            kind,
            seed,
            p,
            settings,
            world.peaks[idx],
            world.knownReleases > 0 || p.night > 0.54,
            small,
          )
        },
        small ? 0.88 : 1.03,
      )
      if (!small) {
        if (kind === 'summit') x -= skinny ? W * 0.225 : W * 0.159
        else if (['town', 'pavilion', 'hall', 'gorge', 'gate'].includes(kind))
          x -= skinny ? W * 0.114 : W * 0.077
      }
      ctx.drawImage(c, x - (drawWidth * s) / 2, y - s * (drawHeight - 12), drawWidth * s, drawHeight * s)
      const b = brushes(ctx, seed + 24)
      cascade(b, p, meta.falls, t, x, y, s)
      for (let [dx, dy, r] of meta.lights) {
        const alpha = (0.18 + 0.48 * density) * (0.9 + 0.07 * Math.sin(t * 3 + dx))
        b.glow(x + dx * s, y + dy * s, r * s, r * s, '#ffa53f', alpha)
      }
      if (small) b.glow(x, y, 289 * s, 17 * s, p.cloud, 0.51)
    })
  }
}

function garden(ctx, atlas, g, world, settings, pos, key) {
  const { W, H, z, p } = g
  const width = clamp(W * 0.77, 924, 1296)
  panels(pos * 1.97, W * 0.038, width, 451 * z, W, (i, x) => {
    const idx = wrap(i, 6),
      type = idx % 4
    const { c } = atlas.get(
      'grove' + key + idx,
      790,
      400,
      (cc) => {
        cc.translate(395, 375)
        if (
          p.inkWash &&
          hasInk('groves') &&
          crossingReeds(cc, p, world.seed + 1153 * idx, settings.season, type)
        )
          return
        nearGarden(cc, p, world.seed + 1153 * idx, settings.season, type)
      },
      0.91,
    )
    const s = z * (1 + (idx % 3) * 0.07)
    const side = clamp(Math.abs(x / W - 0.48) * 1.8)
    const rise = type === 0 || type === 3 ? 238 - 221 * side : 279 - 214 * side
    const y = H + (type === 2 ? -H * 0.038 : s * rise)
    ctx.save()
    ctx.translate(x, y)
    const sign = idx % 2 ? -1 : 1
    ctx.scale(sign * s, s)
    ctx.drawImage(c, -395, -375, 790, 400)
    ctx.restore()
  })
}
function render(ctx, atlas, mirror, world, state, t, settings) {
  const canvas = ctx.canvas
  const g = frameSpace(canvas.width, canvas.height, state, settings, world)
  const { W, H, p, lake } = g,
    pos = state.position,
    key = paperKey(settings)
  const low = settings.quality === 'low'
  if (settings.reducedMotion) t = 0
  atlas.start()
  ctx.save()
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  ctx.lineCap = ctx.lineJoin = 'round'
  atmosphere(ctx, atlas, g, world, p, t, settings)
  air(brushes(ctx, world.seed ^ 6), p, g, pos * 0.04, t, 0)
  for (let layer = 0; layer < 2; layer++) range(ctx, atlas, g, world, pos, key, layer)
  air(brushes(ctx, world.seed ^ 826), p, g, pos * 0.17, t, 1)
  skyline(ctx, atlas, g, world, settings, pos, key)
  air(brushes(ctx, world.seed ^ 33), p, g, pos * 0.29, t, 2)
  birds(ctx, p, g, world.seed, t, pos, settings.reducedMotion)
  settlements(ctx, atlas, g, world, settings, pos, key, t)
  water(ctx, g, p, world, t, pos, low, mirror, atlas, key, settings)
  garden(ctx, atlas, g, world, settings, pos, key)
  const shade = ctx.createLinearGradient(0, 0, 0, H)
  shade.addColorStop(0, p.char + '13')
  shade.addColorStop(0.48, p.char + '00')
  shade.addColorStop(0.78, p.char + '00')
  shade.addColorStop(1, p.char + (p.inkWash ? '22' : '9d'))
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, W, H)
  wind(ctx, p, g, settings, t, pos, world, state.boost)
  traveler(ctx, g, world, settings, state, t)
  silk(ctx, atlas, W, H, world.seed, p.night)
  ctx.restore()
  atlas.clean()
}

export async function createFlight({ canvas, world, settings, onFocus }) {
  if (settings.style !== 'mineral') await warmInk()
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Canvas 2D unavailable')
  const pilot = journey(world, onFocus)
  const low = settings.quality === 'low'
  let atlas = new Atlas(low ? 1 : 1.26, low ? 7150000 : 17500000)
  const mirror = sheet(1, 1)
  const cover = sheet(1, 1)
  let old = '',
    last = 0,
    fade = 0,
    params = settings,
    disposed = false
  function resize(width, height, dpr = 1) {
    if (disposed) return
    const px = Math.min(
      low ? 1.25 : 2,
      dpr,
      Math.sqrt((low ? 1190000 : 3640000) / Math.max(1, width * height)),
    )
    canvas.width = Math.max(1, Math.round(width * px))
    canvas.height = Math.max(1, Math.round(height * px))
    mirror.width = clamp(Math.ceil(canvas.width * 0.73), 1, 1740)
    mirror.height = clamp(Math.ceil(canvas.height * 0.48), 1, 926)
    old = ''
    fade = 0
  }
  function snapshot() {
    if (!old || params.reducedMotion || !canvas.width) return
    cover.width = canvas.width
    cover.height = canvas.height
    cover.getContext('2d').drawImage(canvas, 0, 0)
    fade = 1
  }
  function update(dt, elapsed, opt = settings) {
    if (disposed) return
    const key = paperKey(opt)
    if (old && old !== key) {
      if (dt > 0) snapshot()
      // The transition only needs the last flattened frame, never two full sets of artwork.
      atlas.dispose()
    }
    old = key
    params = opt
    last = elapsed
    const state = pilot.update(dt, opt)
    render(ctx, atlas, mirror, world, state, elapsed, opt)
    if (fade > 0) {
      fade = dt > 0 ? Math.max(0, fade - dt * 2.45) : 0
      ctx.globalAlpha = fade * fade * (3 - 2 * fade)
      ctx.drawImage(cover, 0, 0, canvas.width, canvas.height)
      ctx.globalAlpha = 1
      if (fade === 0) cover.width = cover.height = 1
    }
  }
  function renderStill(width, height) {
    if (
      disposed ||
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      Math.max(width, height) > 4096 ||
      Math.min(width, height) < 1 ||
      width * height > 9000000
    )
      throw new RangeError('Invalid image size')
    const output = sheet(width, height),
      reflection = sheet(Math.round(width * 0.65), Math.round(height * 0.55))
    const hi = new Atlas(clamp(width / 1512, 1.44, 2.28), 48000000)
    try {
      render(output.getContext('2d', { alpha: false }), hi, reflection, world, pilot.state, last, {
        ...params,
        quality: 'high',
      })
      return output
    } finally {
      hi.dispose()
      reflection.width = reflection.height = 1
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    atlas.dispose()
    mirror.width = mirror.height = cover.width = cover.height = 1
  }
  resize(
    canvas.clientWidth || canvas.width,
    canvas.clientHeight || canvas.height,
    window.devicePixelRatio || 1,
  )
  return {
    setAuto: pilot.setAuto,
    setInput: pilot.setInput,
    jumpTo: pilot.jumpTo,
    getStatus: pilot.getStatus,
    resize,
    update,
    dispose,
    renderStill,
  }
}
