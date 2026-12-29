import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseProfile } from '../src/data/profile.js'
import { createWorld } from '../src/world.js'
import { planAlbum, albumSize, prepareAlbum, placeScene } from '../src/art/album.js'
import { viewMonth } from '../src/scene.js'
import { createCanvas } from '@napi-rs/canvas'

const source = parseProfile({
  login: 'river-bend',
  year: 2024,
  through: '2024-04-08',
  days: [
    { date: '2024-02-29', count: 1 },
    { date: '2024-03-31', count: 6 },
    { date: '2024-04-01', count: 7 },
    { date: '2024-04-02', count: 11 },
  ],
})

test('the twelve-month sheet distinguishes measured zeroes, a partial month and dates beyond the cutoff', () => {
  const original = structuredClone(source)
  const { tiles, byline, name } = planAlbum(source, true)
  assert.equal(tiles.length, 12)
  assert.match(byline, /@river-bend.*2024.*截至 4 月 8 日/)
  assert.equal(name, 'GitInk-river-bend-2024-12-months.jpg')
  assert.deepEqual(
    tiles.map((t) => t.total),
    [0, 1, 6, 18, null, null, null, null, null, null, null, null],
  )
  assert.equal(tiles[0].count, '0 次贡献')
  assert.equal(tiles[4].count, '未统计')
  assert.equal(tiles[1].world.days.length, 29)
  assert.equal(tiles[3].world.days.length, 8)
  assert.equal(tiles[3].world.through, '2024-04-08')
  assert.equal(
    tiles.reduce((n, t) => n + (t.total ?? 0), 0),
    source.total,
  )
  assert.ok(tiles.slice(4).every((t) => t.world.empty && t.world.maxIndex === -1))
  assert.deepEqual(source, original)
})

test('each tile uses its own scene and month, independent of the view where export started', () => {
  const p = parseProfile({
    login: 'another-river',
    year: 2024,
    through: '2024-12-31',
    days: source.days,
  })
  const sheet = planAlbum(p, false, 'mineral')
  assert.equal(sheet.tiles[1].count, '1 contribution')
  assert.equal(sheet.tiles[0].count, '0 contributions')
  assert.equal(sheet.tiles[6].label, 'Lotus breeze')
  assert.equal(sheet.tiles[11].number, '12')
  assert.deepEqual(
    sheet.tiles.map((t) => t.settings.season),
    [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3],
  )
  for (const [i, t] of sheet.tiles.entries()) {
    const expected = createWorld(p, i + 1)
    assert.equal(t.settings.style, 'mineral')
    assert.equal(t.settings.hour, expected.scene.hour)
    assert.equal(t.world.seed, expected.seed)
    assert.equal(t.world.login, p.login)
    assert.equal(viewMonth(t.world, t.settings.season), i + 1)
  }
  assert.doesNotMatch(sheet.byline, /Through/)
  assert.equal(new Set(sheet.tiles.map((t) => t.label)).size, 12)
  assert.notEqual(planAlbum(source, true).tiles[6].world.seed, sheet.tiles[6].world.seed)
})

test('three by four sheet preserves the wide panels, captions and margins of the original', () => {
  const { width, height } = albumSize
  assert.deepEqual([width, height], [2668, 2178])
  const album = planAlbum(source, false)
  const canvas = createCanvas(width, height),
    ctx = canvas.getContext('2d')
  prepareAlbum(ctx, album)
  const tile = createCanvas(16, 8),
    p = tile.getContext('2d')
  const pixel = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data)
  for (const [i, t] of album.tiles.entries()) {
    assert.equal(t.x, 43 + (i % 3) * 870)
    assert.equal(t.y, 43 + Math.floor(i / 3) * 530)
    p.fillStyle = 'rgb(' + (i + 10) + ',54,92)'
    p.fillRect(0, 0, 16, 8)
    placeScene(ctx, tile, t)
  }
  for (const [i, t] of album.tiles.entries()) {
    assert.deepEqual(pixel(t.x + 421, t.y + 215), [i + 10, 54, 92, 255])
    assert.deepEqual(pixel(t.x + 850, t.y + 215), [247, 244, 235, 255])
  }
})
