import { inscription } from './motion.js'
import { palette } from './palette.js'
import { periodTitle, metrics, summaryLine, dayLabel } from '../period.js'

// One sheet, with the same words and three values as the browser view.
export function printSummary(ctx, painting, world, settings, zh) {
  const W = 1440,
    H = 1980,
    artH = 1320
  const night = palette(settings.season, settings.hour, settings.style).night > 0.56
  const paper = night ? '#17252f' : '#f8f5ed',
    ink = night ? '#fff9e9' : '#20231f',
    soft = night ? '#cbd3cd' : '#60675f'
  ctx.save()
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, W, H)
  ctx.drawImage(painting, 0, 0, W, artH)
  inscription(ctx, W, artH, world, settings, { signature: false })
  const blend = ctx.createLinearGradient(0, artH - 209, 0, artH)
  blend.addColorStop(0, paper + '00')
  blend.addColorStop(0.93, paper)
  ctx.fillStyle = blend
  ctx.fillRect(0, artH - 209, W, 211)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'center'
  const serif = '"Times New Roman","Songti SC","Noto Serif CJK SC",SimSun,serif'
  const sans = '-apple-system,system-ui,"Microsoft YaHei",sans-serif'
  ctx.font = '500 70px ' + serif
  ctx.fillStyle = ink
  ctx.fillText(periodTitle(world, zh), W / 2, 1361, 1240)
  ctx.font = '400 38px ' + sans
  ctx.fillStyle = soft
  ctx.fillText(summaryLine(world, zh), W / 2, 1442, 1250)
  const values = metrics(world, zh)
  values.forEach(([value, caption], i) => {
    const x = [287, 720, 1153][i]
    ctx.font = '400 110px "Times New Roman",serif'
    ctx.fillStyle = ink
    ctx.fillText(value, x, 1630, 373)
    ctx.font = '400 36px ' + sans
    ctx.fillStyle = soft
    ctx.fillText(caption, x, 1700, 368)
  })
  ctx.fillStyle = soft + '55'
  ctx.fillRect(90, 1805, 1260, 1.8)
  ctx.font = '600 52px Cormorant, Georgia, serif'
  ctx.textAlign = 'left'
  ctx.fillStyle = ink
  ctx.fillText('@' + world.login, 90, 1902, 725)
  const notes = []
  if (settings.sample) notes.push(zh ? '示例' : 'Sample')
  if (world.partial) notes.push((zh ? '截至 ' : 'Through ') + dayLabel(world.through, zh))
  notes.push('GitInk')
  ctx.textAlign = 'right'
  ctx.fillStyle = soft
  ctx.font = '400 32px ' + sans
  ctx.fillText(notes.join('  ·  '), 1350, 1901, 505)
  ctx.restore()
}
