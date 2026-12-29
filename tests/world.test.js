import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { demoProfile, parseProfile } from '../src/data/index.js'
import { createWorld, seasonOf } from '../src/world.js'
import { layout } from '../src/art/landscape.js'
import { palette } from '../src/art/palette.js'
import { createLand } from '../src/flight/land.js'
import { createPilot } from '../src/flight/pilot.js'
import { cardSvg } from '../src/art/card.js'

test('the bundled calendar preserves days, weeks and the longest cross-week streak', () => {
  const w = createWorld(demoProfile)
  assert.equal(w.total, 451)
  assert.equal(w.active, 20)
  assert.equal(w.longest, 6)
  assert.equal(w.busiest.date, '2026-07-09')
  assert.deepEqual(
    w.peaks.map((q) => q.value),
    [50, 188, 4, 77, 47, 27, 58],
  )
  assert.equal(w.peaks[1].height, 1)
  assert.equal(w.peaks.at(-1).to, w.through)
  assert.equal(
    w.months.reduce((a, b) => a + b),
    w.total,
  )
})
test('Sunday and Monday split into separate peaks; a 54-week leap year stays inside the paper', () => {
  const days = Array.from({ length: 366 }, (_, i) => ({
    date: new Date(Date.UTC(2012, 0, 1 + i)).toISOString().slice(0, 10),
    count: i + 1,
  }))
  const w = createWorld(parseProfile({ login: 'Peak', days }))
  assert.equal(w.peaks.length, 54)
  assert.equal(w.longest, 366)
  assert.equal(w.peaks[0].from, w.peaks[0].to)
  assert.equal(w.peaks.at(-1).from, '2012-12-31')
  for (const aspect of [9 / 19.5, 1, 16 / 9, 2.5]) {
    const g = layout(w, aspect)
    assert.deepEqual(g, layout(w, aspect))
    assert.equal(g.peaks.length, 54)
    for (const [i, k] of g.peaks.entries()) {
      assert.ok(k.ny > 0 && k.y < g.lake && k.nx > 0 && k.nx < 1)
      if (i) assert.ok(g.peaks[i - 1].x < k.x)
    }
  }
})
test('empty calendars have no contribution marks or hidden invented activity', () => {
  const w = createWorld(parseProfile({ login: 'quiet', days: [{ date: '2024-02-29', count: 0 }] }))
  assert.equal(w.empty, true)
  assert.equal(w.maxIndex, -1)
  assert.equal(w.high, 0)
  assert.equal(w.busiest, null)
  assert.equal(w.peaks[0].value, 0)
  assert.equal(layout(w, 1).falls.length, 0)
})
test('seasons follow northern meteorological months; night wraps cleanly', () => {
  assert.deepEqual(
    Array.from({ length: 12 }, (_, i) => seasonOf(new Date(2025, i, 2))),
    [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3],
  )
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(palette(i, 0), palette(i, 24))
    assert.equal(palette(i, 0).night, 1)
    assert.equal(palette(i, 12).night, 0)
  }
})
test('animated profile has an embedded image, reduced motion and no remote dependencies', () => {
  const o = { world: createWorld(demoProfile), settings: { season: 1 }, width: 600, height: 200 }
  const svg = cardSvg({ ...o, png: 'data:image/png;base64,AA==' })
  assert.match(svg, /prefers-reduced-motion/)
  assert.doesNotMatch(svg, /href="(?!data:)|<script/)
  assert.throws(() => cardSvg({ ...o, png: 'https://example.org/a.png' }))
})
test('autopilot covers every week, recovers from steering, clears obstacles and handles long frames', () => {
  const w = createWorld(demoProfile),
    land = createLand(w, false)
  const camera = new PerspectiveCamera(55, 1.78, 0.23, 2100),
    root = new Group()
  const pilot = createPilot(land, camera, root)
  const verify = () => {
    const { x, y, z } = root.position,
      cam = camera.position
    assert.ok(Number.isFinite(x + y + z + cam.x + cam.y + cam.z))
    assert.ok(y > land.floor(x, z))
    assert.ok(cam.y > land.floor(cam.x, cam.z))
  }
  for (let j = 0; j < 1250; j++) {
    pilot.update(0.1, j * 0.1, {})
    verify()
  }
  assert.equal(pilot.getStatus().visited, w.peaks.length)
  pilot.setAuto(false)
  for (let j = 0; j < 500; j++) {
    pilot.setInput({ x: Math.sin(j * 0.05), y: Math.cos(j * 0.09), boost: j % 5 > 0 })
    pilot.update(j % 20 === 0 ? 0.57 : 0.053, 130 + j * 0.07, {})
    verify()
  }
  pilot.setAuto(true)
  pilot.jumpTo(-1)
  assert.equal(pilot.getStatus().focus, w.peaks.length - 1)
  pilot.jumpTo(w.peaks.length)
  assert.equal(pilot.getStatus().focus, 0)
})
