import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { fileURLToPath } from 'node:url'
import { brew, studies, registerInk, hasInk, prints, press } from '../src/art/impressions.js'
import { paintBase } from '../src/art/landscape.js'
import { demoProfile } from '../src/data/demo.js'
import { createWorld } from '../src/world.js'

test('ink studies cover the brush catalogue without painting white rectangles', async () => {
  for (const key of studies) {
    const texture = await loadImage(
      fileURLToPath(new URL('../public/ink/' + key + '.webp', import.meta.url)),
    )
    const canvas = brew(texture, createCanvas, key)
    registerInk(key, canvas)
    assert(hasInk(key))
    const parts = Object.values(prints).filter(([source]) => source === key)
    assert(parts.length > 0)
    for (const [, x, y, w, h, u, v] of parts) {
      assert(x >= 0 && y >= 0 && x + w <= canvas.width && y + h <= canvas.height)
      assert(u >= x && u < x + w && v >= y && v < y + h)
    }
  }
  const c = createCanvas(144, 144),
    ctx = c.getContext('2d')
  for (const kind of Object.keys(prints)) {
    ctx.clearRect(0, 0, 144, 144)
    const [, x, y, w, h, u, v] = prints[kind]
    assert(press(ctx, kind, 6 + ((u - x) * 132) / w, 6 + ((v - y) * 132) / h, 132, 132, 1, false))
    const data = ctx.getImageData(6, 6, 132, 132).data
    let ink = 0,
      negative = 0
    for (let j = 3; j < data.length; j += 4) {
      if (data[j] > 60) ink++
      if (data[j] < 6) negative++
    }
    assert(ink > 80 && negative > 150, kind)
  }
})
test('ink and mineral editions draw the same calendar, with different pigments', () => {
  const world = createWorld(demoProfile)
  const c = createCanvas(830, 442)
  const render = (style) => {
    const g = paintBase(c, world, { season: 0, hour: 16.8, style })
    assert.equal(g.peaks.length, 7)
    assert.equal(g.peaks[1].size, 188)
    return c.toBuffer('image/png')
  }
  const original = render('ink')
  assert.notDeepEqual(render('mineral'), original)
  assert.deepEqual(render('ink'), original)
})

test('brushwork changes without a name or caption when the daily pattern or account changes', () => {
  const canvas = createCanvas(480, 248)
  const paint = (login, a, b) => {
    const world = createWorld(
      {
        login,
        year: 2024,
        through: '2024-12-31',
        days: [
          { date: '2024-07-01', count: a },
          { date: '2024-07-03', count: b },
        ],
      },
      7,
    )
    paintBase(canvas, world, { season: 1, hour: 11, style: 'ink' })
    return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
  }
  const original = paint('crane', 3, 11)
  const changed = (other) => {
    let affected = 0
    for (let i = 0; i < other.length; i += 4)
      if (Math.abs(original[i + 1] - other[i + 1]) > 12) affected++
    return affected / (other.length / 4)
  }
  assert.equal(changed(paint('Crane', 3, 11)), 0)
  assert(changed(paint('crane', 11, 3)) > 0.04)
  assert(changed(paint('willow', 3, 11)) > 0.04)
})
