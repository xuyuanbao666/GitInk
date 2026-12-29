import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas } from '@napi-rs/canvas'
import { pigment } from '../src/scroll/paint.js'
import { drawRider } from '../src/scroll/rider.js'
import { drawTree } from '../src/scroll/trees.js'
import { drawPlace } from '../src/scroll/places.js'
import { drawJunk, drawLotus } from '../src/scroll/lake-life.js'

// Some Canvas hosts cache the last assigned style in the JS getter after restore().
// Check the actual brushes with two marks in a clear corner of the canvas.
function swatch(ctx) {
  ctx.fillRect(0, 0, 4, 4)
  ctx.strokeRect(8, 2, 4, 4)
  const data = ctx.getImageData(0, 0, 16, 8).data
  ctx.clearRect(0, 0, 16, 8)
  return data
}

function render(draw, style, hour = 12, seed = 2026) {
  const width = 448,
    height = 336
  const ctx = createCanvas(width, height).getContext('2d')
  ctx.fillStyle = '#981bfe'
  ctx.strokeStyle = '#f19712'
  ctx.lineWidth = 3
  ctx.lineJoin = 'bevel'
  ctx.lineCap = 'square'
  ctx.globalAlpha = 0.8
  const brushes = swatch(ctx)
  ctx.translate(width / 2, 265)
  ctx.scale(0.7, 0.7)
  const transform = ctx.getTransform().toJSON()
  const season = 1
  draw(ctx, { palette: pigment({ season, hour, style }), season, seed })
  assert.deepEqual(ctx.getTransform().toJSON(), transform)
  assert.equal(ctx.globalAlpha, 0.8)
  assert.equal(ctx.globalCompositeOperation, 'source-over')
  assert.equal(ctx.lineWidth, 3)
  assert.equal(ctx.lineJoin, 'bevel')
  assert.equal(ctx.lineCap, 'square')
  ctx.resetTransform()
  assert.deepEqual(swatch(ctx), brushes, 'the caller can still fill and stroke after drawing')

  const pixels = Buffer.from(ctx.getImageData(0, 0, width, height).data.buffer)
  let visible = 0,
    clear = 0,
    chroma = 0,
    luma = 0
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3]
    if (!alpha) clear++
    if (alpha < 100) continue // Exclude faint glows and antialiased edges from the colour means.
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2]
    visible++
    chroma += Math.max(r, g, b) - Math.min(r, g, b)
    luma += 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  assert.ok(visible > 500, 'the subject must leave visible marks')
  assert.ok(clear > (width * height) / 2, 'the surrounding landscape must show through')
  return { pixels, chroma: chroma / visible, luma: luma / visible }
}

function checkPainter(name, draw, seeded = true) {
  test(`scroll ${name} preserves the canvas and renders reproducible ink and mineral pigments`, () => {
    const day = render(draw)
    const night = render(draw, 'ink', 0)
    const mineralDay = render(draw, 'mineral')
    const mineralNight = render(draw, 'mineral', 0)
    assert.ok(day.pixels.equals(render(draw, 'ink').pixels), 'the default must reproduce explicit ink')
    assert.ok(mineralDay.pixels.equals(render(draw, 'mineral').pixels), 'mineral must be repeatable')
    if (seeded) {
      const other = render(draw, 'ink', 12, 1284)
      assert.ok(!day.pixels.equals(other.pixels), 'the seed should vary the brushwork')
    }
    assert.ok(day.chroma + 8 < mineralDay.chroma, 'ink should use more muted daylight colours')
    assert.ok(night.chroma + 8 < mineralNight.chroma, 'ink should stay muted in moonlight')
    assert.ok(night.luma < day.luma, 'night should darken the ink')
    assert.ok(!mineralDay.pixels.equals(mineralNight.pixels), 'mineral pigments must respond to light')
  })
}

function rider(time, reducedMotion = false) {
  return (ctx, { palette }) => {
    drawRider(ctx, { ink: palette.inkWash, night: palette.night, time, reducedMotion, boost: 0.4 })
  }
}

checkPainter('rider', rider(1.25), false)
for (const kind of ['pine', 'flower', 'willow', 'bamboo']) {
  checkPainter(kind, (ctx, options) => drawTree(ctx, kind, { ...options, detail: 2 }))
}
for (const kind of ['pagoda', 'hall', 'pavilion', 'gate', 'village', 'bridge', 'rope']) {
  checkPainter(kind, (ctx, options) => drawPlace(ctx, kind, { ...options, lit: true }))
}
for (const kind of ['sail', 'fisher']) {
  checkPainter(kind, (ctx, options) => drawJunk(ctx, { ...options, kind }))
}
checkPainter('lotus', drawLotus)

test('the rider moves with time and holds a fixed pose with reduced motion', () => {
  assert.ok(!render(rider(0)).pixels.equals(render(rider(1)).pixels))
  assert.ok(render(rider(0, true)).pixels.equals(render(rider(1, true)).pixels))
})
