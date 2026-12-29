import qrCode from 'qrcode-generator'
import { brushes } from './brush.js'
import { periodKey } from '../period.js'
import { inscription } from './motion.js'
import { palette } from './palette.js'

function footer(ctx, world, settings) {
  if (settings.style === 'mineral') {
    const shade = ctx.createLinearGradient(0, 1880, 0, 2560)
    shade.addColorStop(0, '#06232b00')
    shade.addColorStop(0.67, '#08212be9')
    shade.addColorStop(1, '#061e26')
    ctx.fillStyle = shade
    ctx.fillRect(0, 1880, 1440, 680)
    return {
      ink: '#ffedca',
      accent: '#f9d79b',
      detail: '#e8dfc6',
      hint: '#ead5abbf',
      rule: '#f9d79b91',
    }
  }

  // Leave the boat intact and let its reflection dissolve into the paper.
  const night = palette(settings.season, settings.hour, settings.style).night > 0.5
  const paper = night ? '#131e24' : '#f6f3eb'
  const shade = ctx.createLinearGradient(0, 1890, 0, 2220)
  shade.addColorStop(0, paper + '00')
  shade.addColorStop(0.25, paper + '50')
  shade.addColorStop(0.52, paper + 'e6')
  shade.addColorStop(1, paper)
  ctx.fillStyle = shade
  ctx.fillRect(0, 1890, 1440, 670)
  ctx.save()
  ctx.translate(0, 1940)
  brushes(ctx, world.seed ^ 142).texture(1440, 620, 0.57)
  ctx.restore()
  return night
    ? { ink: '#f6f3eb', accent: '#ed9b84', detail: '#d5d9d5', hint: '#c2cbca', rule: '#c2cbca61' }
    : { ink: '#18201f', accent: '#9d3527', detail: '#393f3c', hint: '#515954', rule: '#44494270' }
}

// Rasterize last, on whole device pixels, including four clear modules on every side.
function drawCode(ctx, url, mineral) {
  const code = qrCode(0, 'M')
  code.addData(url, 'Byte')
  code.make()
  const { width: w, height: h } = ctx.canvas
  const cells = code.getModuleCount()
  const quiet = 4
  const span = cells + 2 * quiet
  const size = Math.max(1, Math.floor((360 * Math.min(w / 1440, h / 2560)) / span))
  const box = span * size
  const x = Math.round((1354 * w) / 1440) - box,
    y = Math.round((2430 * h) / 2560) - box
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = mineral ? '#fff9ed' : '#fffef9'
  ctx.fillRect(x, y, box, box)
  ctx.fillStyle = mineral ? '#08222b' : '#141a1a'
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < cells; j++)
      if (code.isDark(i, j)) ctx.fillRect(x + (j + quiet) * size, y + (i + quiet) * size, size, size)
  ctx.restore()
}

function signature(ctx, login, width, mineral) {
  const name = '@' + login
  ctx.font = '600 89px Cormorant, Georgia, serif'
  const ratio = mineral ? 1 : ctx.measureText(name).width / width
  if (ratio > 1.8) {
    // Keep unusually long handles legible without abbreviating the account name.
    const split = Math.ceil(name.length / 2)
    ctx.font = '600 53px Cormorant, Georgia, serif'
    ctx.fillText(name.slice(0, split), 87, 2160, width)
    ctx.fillText(name.slice(split), 87, 2220, width)
  } else {
    if (ratio > 1) ctx.font = '600 ' + Math.floor(89 / ratio) + 'px Cormorant, Georgia, serif'
    ctx.fillText(name, 84, 2206, width)
  }
}

// Encode the public URL locally. Imported files never get an outbound QR link.
export function portrait(ctx, world, settings, url, zh) {
  const { width: w, height: h } = ctx.canvas
  const mineral = settings.style === 'mineral'
  if (settings.imported) url = ''
  inscription(ctx, w, h, world, settings, { signature: false })
  ctx.save()
  ctx.scale(w / 1440, h / 2560)
  const { ink, accent, detail, hint, rule } = footer(ctx, world, settings)
  const type = mineral
    ? 'system-ui,sans-serif'
    : zh
      ? '"Noto Serif SC", "Songti SC", SimSun, serif'
      : 'Cormorant, Georgia, serif'
  ctx.fillStyle = ink
  ctx.textAlign = 'left'
  signature(ctx, world.login, url ? 845 : 1280, mineral)
  ctx.font = '600 46px Cormorant, Georgia, serif'
  ctx.fillStyle = accent
  ctx.fillText('GitInk   /   ' + periodKey(world), 87, 2100)
  const n = world.empty ? 0 : world.peaks.length
  ctx.fillStyle = detail
  ctx.font = (mineral ? '400 39px ' : zh ? '500 39px ' : '600 44px ') + type
  const count = world.total.toLocaleString('en-US')
  const desc = zh
    ? count + ' 次贡献   ·   ' + n + ' 个活跃周'
    : count +
      (world.total === 1 ? ' contribution' : ' contributions') +
      '   ·   ' +
      n +
      (n === 1 ? ' active week' : ' active weeks')
  ctx.fillText(desc, 88, 2290, url ? 870 : 1200)
  ctx.fillStyle = rule
  ctx.fillRect(90, 2343, url ? 826 : 1260, 2)
  if (url) {
    ctx.fillStyle = ink
    ctx.font = zh ? '52px Ink, KaiTi, serif' : '600 49px Cormorant, Georgia, serif'
    ctx.fillText(zh ? '御剑入画' : 'Scan to fly through the valley', 87, 2421, 870)
    if (zh) {
      ctx.font = (mineral ? '400 31px ' : '500 33px ') + type
      ctx.fillStyle = hint
      ctx.fillText('扫码进入我的山河', 328, 2418, 600)
    }
    drawCode(ctx, url, mineral)
  } else {
    ctx.font = '600 40px Cormorant, Georgia, serif'
    ctx.fillStyle = ink
    ctx.fillText(world.month ? 'GitInk   ·   A month in ink' : 'GitInk   ·   A year in ink', 88, 2420)
  }
  ctx.restore()
}
