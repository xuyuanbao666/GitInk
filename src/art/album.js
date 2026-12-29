import { createWorld } from '../world.js'
import { bounds, dayLabel } from '../period.js'
import { sceneTitle } from '../scene.js'

// Corresponds to the twelve-scene sheet: three columns, four rows, 2668 × 2178.
const width = 842,
  height = 430,
  gutter = 28,
  border = 43,
  caption = 72
export const albumSize = Object.freeze({
  width: 3 * width + 2 * gutter + 2 * border,
  height: 4 * (height + caption) + 3 * gutter + 2 * border,
  tileWidth: Math.round(width * 1.42),
  tileHeight: Math.round(height * 1.42),
})

export function planAlbum(profile, zh, style = 'ink') {
  const { year, login } = profile
  const { lastMonth, partial, through } = bounds(profile)
  const notes = ['@' + login, String(year)]
  if (partial) notes.push((zh ? '截至 ' : 'Through ') + dayLabel(through, zh))
  // A cut-off calendar can still illustrate a season. Never report a zero
  // contribution count for dates outside it or change the original data.
  const scenery = { login, year, through: year + '-12-31', days: [] }
  const tiles = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1
    const recorded = month <= lastMonth
    const world = createWorld(recorded ? profile : scenery, month)
    const total = recorded ? world.total : null
    const count = recorded
      ? total.toLocaleString('en-US') +
        (zh ? ' 次贡献' : total === 1 ? ' contribution' : ' contributions')
      : zh
        ? '未统计'
        : 'Not covered'
    return {
      world,
      total,
      count,
      label: sceneTitle(month, zh),
      number: String(month).padStart(2, '0'),
      settings: { style, season: world.scene.season, hour: world.scene.hour },
      x: border + (i % 3) * (width + gutter),
      y: border + Math.floor(i / 3) * (height + caption + gutter),
    }
  })
  return { tiles, byline: notes.join('   ·   '), name: `GitInk-${login}-${year}-12-months.jpg` }
}

export function prepareAlbum(ctx, album) {
  ctx.save()
  ctx.fillStyle = '#f7f4eb'
  ctx.fillRect(0, 0, albumSize.width, albumSize.height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '400 21px Georgia, "Songti SC", SimSun, serif'
  ctx.fillStyle = '#5c625a'
  ctx.fillText(album.byline, albumSize.width / 2, border / 2 + 1, albumSize.width - 2 * border)
  ctx.textBaseline = 'alphabetic'
  for (const tile of album.tiles) {
    const { x, y, label, count, number } = tile
    ctx.fillStyle = '#edeadd'
    ctx.fillRect(x, y, width, height)
    const baseline = y + height + caption * 0.72
    ctx.textAlign = 'left'
    ctx.font = '500 31px Georgia, serif'
    ctx.fillStyle = '#a93226'
    ctx.fillText(number, x + 5, baseline)
    ctx.fillStyle = '#252d2b'
    ctx.font = '500 31px "Songti SC","Noto Serif CJK SC",SimSun,Georgia,serif'
    ctx.fillText(label, x + 63, baseline, width * 0.49)
    ctx.textAlign = 'right'
    ctx.fillStyle = tile.total === null ? '#868880' : '#60665e'
    ctx.font = '400 23px -apple-system,system-ui,"Microsoft YaHei",sans-serif'
    ctx.fillText(count, x + width - 4, y + height + caption * 0.7, width * 0.4)
  }
  ctx.restore()
}

export function placeScene(ctx, image, tile) {
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, tile.x, tile.y, width, height)
  ctx.restore()
}
