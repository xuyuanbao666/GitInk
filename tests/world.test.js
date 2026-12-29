import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demoProfile } from '../src/data/demo.js'
import { parseProfile } from '../src/data/profile.js'
import { createWorld, seasonOf } from '../src/world.js'
import { layout } from '../src/art/landscape.js'
import { palette } from '../src/art/palette.js'
import { cardSvg } from '../src/art/card.js'
import { chapterKind, journey, SPACING } from '../src/scroll/journey.js'

function leapYearWorld() {
  const days = Array.from({ length: 366 }, (_, i) => ({
    date: new Date(Date.UTC(2012, 0, 1 + i)).toISOString().slice(0, 10),
    count: i + 1,
  }))
  return createWorld(parseProfile({ login: 'Peak', days }))
}

function emptyWorld() {
  return createWorld(parseProfile({ login: 'quiet', days: [{ date: '2024-02-29', count: 0 }] }))
}

function advance(pilot, seconds, settings) {
  for (let frame = 0; frame < seconds * 10; frame++) pilot.update(0.1, settings)
}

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
  const w = leapYearWorld()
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
  const w = emptyWorld()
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

test('cruise visits all 54 weeks in order and scrolls continuously into the next year', () => {
  const w = leapYearWorld()
  const changes = []
  const pilot = journey(w, (i) => changes.push(i))
  const lap = w.peaks.length * SPACING
  const initialHeight = pilot.state.y
  let changedHeight = false
  assert.equal(pilot.getStatus().auto, true)
  // Bound the simulation so a stalled journey fails instead of hanging the test.
  for (let frame = 0; frame < 12000 && pilot.state.position < lap; frame++) {
    const before = pilot.state.position
    const { position, y } = pilot.update(0.1)
    assert.ok(position > before && position - before < SPACING / 2)
    assert.ok(y > 0 && y < 1)
    if (y !== initialHeight) changedHeight = true
  }
  assert.ok(pilot.state.position >= lap)
  assert.ok(changedHeight)
  assert.deepEqual(changes, [...w.peaks.keys(), 0])
  const status = pilot.getStatus()
  assert.equal(status.focus, 0)
  assert.equal(status.visited, 54)
  assert.equal(status.total, 54)
  assert.ok(Math.abs(status.distance * 10 - pilot.state.position) < 1e-6)
})

test('manual turns cross the year boundary both ways and cruise restores forward travel', () => {
  const w = createWorld(demoProfile)
  const changes = []
  const pilot = journey(w, (i) => changes.push(i))
  pilot.setAuto(false)
  assert.equal(pilot.getStatus().auto, false)
  for (const direction of [-1, 1]) {
    const start = pilot.state.position
    const distance = pilot.getStatus().distance
    pilot.setInput({ x: direction })
    for (let frame = 0; frame < 200 && Math.abs(pilot.state.position - start) < SPACING; frame++) {
      pilot.update(0.1)
    }
    const status = pilot.getStatus()
    assert.equal(status.direction, direction)
    assert.equal(status.heading, direction < 0 ? 270 : 90)
    assert.ok((pilot.state.position - start) * direction >= SPACING)
    assert.ok(status.distance > distance)
  }
  assert.deepEqual(changes, [0, w.peaks.length - 1, 0])
  assert.equal(pilot.getStatus().visited, 2)
  pilot.setInput({ x: -1 })
  pilot.update(0.1)
  assert.equal(pilot.getStatus().direction, -1)
  const before = pilot.state.position
  pilot.setInput({})
  pilot.setAuto(true)
  advance(pilot, 1)
  assert.equal(pilot.getStatus().auto, true)
  assert.equal(pilot.getStatus().direction, 1)
  assert.ok(pilot.state.position > before)
})

test('small stick drift does not reverse travel and combined inputs saturate at full deflection', () => {
  const w = createWorld(demoProfile)
  const full = journey(w)
  const combined = journey(w)
  for (const pilot of [full, combined]) {
    pilot.setAuto(false)
    pilot.setInput({ x: -0.01 })
    pilot.update(0.1)
    assert.equal(pilot.getStatus().direction, 1)
  }
  full.setInput({ x: 1, y: 1 })
  combined.setInput({ x: 2, y: 2 })
  full.update(0.2)
  combined.update(0.2)
  assert.equal(combined.getStatus().speed, full.getStatus().speed)
  assert.equal(combined.getStatus().altitude, full.getStatus().altitude)
})

test('boost increases speed and distance, releasing it slows down, and reduced motion travels less', () => {
  const w = createWorld(demoProfile)
  const normal = journey(w)
  const boosted = journey(w)
  const calm = journey(w)
  boosted.setInput({ boost: true })
  advance(normal, 2)
  advance(boosted, 2)
  advance(calm, 2, { reducedMotion: true })
  const fast = boosted.getStatus()
  assert.ok(fast.speed > normal.getStatus().speed)
  assert.ok(fast.distance > normal.getStatus().distance)
  assert.ok(calm.getStatus().distance < normal.getStatus().distance)
  boosted.setInput({ boost: false })
  advance(boosted, 2)
  assert.ok(boosted.getStatus().speed < fast.speed)
  assert.ok(boosted.getStatus().boost < fast.boost)
})

test('held climb and descent stop inside the canvas and can reverse at either limit', () => {
  const pilot = journey(createWorld(demoProfile))
  pilot.setAuto(false)
  for (const y of [1, -1]) {
    const start = pilot.getStatus().altitude
    pilot.setInput({ y, boost: true })
    advance(pilot, 4)
    const limit = pilot.getStatus().altitude
    assert.ok((limit - start) * y > 0)
    assert.ok(pilot.state.y > 0 && pilot.state.y < 1)
    advance(pilot, 1)
    assert.equal(pilot.getStatus().altitude, limit)
    pilot.setInput({ y: -y })
    pilot.update(0.1)
    assert.ok((limit - pilot.getStatus().altitude) * y > 0)
  }
})

test('paused or invalid frames do not move the rider and long frames cannot skip a week', () => {
  const pilot = journey(createWorld(demoProfile))
  const start = pilot.getStatus()
  for (const dt of [0, -1, NaN]) {
    pilot.update(dt)
    assert.deepEqual(pilot.getStatus(), start)
  }
  pilot.update(120)
  assert.ok(pilot.state.position > 0 && pilot.state.position < SPACING / 2)
  assert.equal(pilot.getStatus().focus, 0)
  assert.ok(Number.isFinite(pilot.getStatus().altitude))
})

test('peak jumps wrap in both directions without adding travel or duplicate visits', () => {
  const w = createWorld(demoProfile)
  const n = w.peaks.length
  const changes = []
  const pilot = journey(w, (i) => changes.push(i))
  advance(pilot, 1)
  const distance = pilot.getStatus().distance
  assert.equal(chapterKind(w, 0), 'river')
  assert.deepEqual(
    [...w.peaks.keys()].filter((i) => chapterKind(w, i) === 'summit'),
    [w.maxIndex],
  )
  for (const [target, index] of [
    [-1, n - 1],
    [-n - 1, n - 1],
    [n, 0],
    [2 * n + w.maxIndex, w.maxIndex],
  ]) {
    pilot.jumpTo(target)
    assert.equal(pilot.state.position, index * SPACING)
    assert.equal(pilot.getStatus().focus, index)
    assert.equal(pilot.getStatus().distance, distance)
  }
  pilot.jumpTo(NaN)
  pilot.jumpTo(Infinity)
  assert.equal(pilot.getStatus().kind, 'summit')
  assert.equal(pilot.getStatus().visited, 3)
  assert.deepEqual(changes, [0, n - 1, 0, w.maxIndex])
})

test('the first week can be a summit only when there is another active week', () => {
  const days = [
    { date: '2024-01-01', count: 9 },
    { date: '2024-01-08', count: 1 },
  ]
  const single = createWorld(parseProfile({ login: 'Peak', days: days.slice(0, 1) }))
  const pair = createWorld(parseProfile({ login: 'Peak', days }))
  assert.equal(journey(single).getStatus().kind, 'river')
  assert.equal(journey(pair).getStatus().kind, 'summit')
})

test('an empty year stays on the same quiet chapter across travel and jumps', () => {
  const w = emptyWorld()
  const changes = []
  const pilot = journey(w, (i) => changes.push(i))
  assert.equal(chapterKind(w, 0), 'quiet')
  pilot.jumpTo(-1)
  advance(pilot, 30)
  assert.ok(pilot.state.position > SPACING)
  pilot.jumpTo(54)
  assert.equal(pilot.getStatus().focus, 0)
  assert.equal(pilot.getStatus().kind, 'quiet')
  assert.deepEqual(changes, [0])
  assert.equal(w.total, 0)
})
