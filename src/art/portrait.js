import qrCode from 'qrcode-generator'
import { inscription } from './motion.js'

// Encode the public URL locally. Imported files never get an outbound QR link.
export function portrait(ctx, world, settings, url, zh) {
  const { width: w, height: h } = ctx.canvas
  inscription(ctx, w, h, world, settings, { signature: false })
  ctx.save()
  ctx.scale(w / 1440, h / 2560)
  const shade = ctx.createLinearGradient(0, 1880, 0, 2560)
  shade.addColorStop(0, '#06232b00')
  shade.addColorStop(0.67, '#08212be9')
  shade.addColorStop(1, '#061e26')
  ctx.fillStyle = shade
  ctx.fillRect(0, 1880, 1440, 680)
  const ink = '#ffedca'
  ctx.fillStyle = ink
  ctx.textAlign = 'left'
  ctx.font = '600 89px Cormorant, Georgia, serif'
  ctx.fillText('@' + world.login, 84, 2206, url ? 845 : 1280)
  ctx.font = '600 46px Cormorant, Georgia, serif'
  ctx.fillStyle = '#f9d79b'
  ctx.fillText('GitInk   /   ' + world.year, 87, 2100)
  const n = world.empty ? 0 : world.peaks.length
  ctx.fillStyle = '#e8dfc6'
  ctx.font = '400 39px system-ui,sans-serif'
  const count = world.total.toLocaleString('en-US')
  const desc = zh
    ? count + ' 次贡献   ·   ' + n + ' 个活跃周'
    : count +
      (world.total === 1 ? ' contribution' : ' contributions') +
      '   ·   ' +
      n +
      (n === 1 ? ' active week' : ' active weeks')
  ctx.fillText(desc, 88, 2290, url ? 870 : 1200)
  ctx.fillStyle = '#f9d79b91'
  ctx.fillRect(90, 2343, url ? 826 : 1260, 2)
  if (url) {
    const code = qrCode(0, 'M')
    code.addData(url, 'Byte')
    code.make()
    const cells = code.getModuleCount(),
      size = Math.floor(360 / (cells + 8)),
      box = (cells + 8) * size
    const x = 1354 - box,
      y = 2430 - box
    ctx.fillStyle = '#fff9ed'
    ctx.fillRect(x, y, box, box)
    ctx.fillStyle = '#08222b'
    for (let i = 0; i < cells; i++)
      for (let j = 0; j < cells; j++)
        if (code.isDark(i, j)) ctx.fillRect(x + (j + 4) * size, y + (i + 4) * size, size, size)
    ctx.fillStyle = ink
    ctx.font = zh ? '52px Ink, KaiTi, serif' : '600 49px Cormorant, Georgia, serif'
    ctx.fillText(zh ? '御剑入画' : 'Scan to fly through the valley', 87, 2421)
    if (zh) {
      ctx.font = '400 31px system-ui,sans-serif'
      ctx.fillStyle = '#ead5abbf'
      ctx.fillText('扫码进入我的山河', 328, 2418)
    }
  } else {
    ctx.font = '600 40px Cormorant, Georgia, serif'
    ctx.fillStyle = ink
    ctx.fillText('GitInk   ·   A year in ink', 88, 2420)
  }
  ctx.restore()
}
