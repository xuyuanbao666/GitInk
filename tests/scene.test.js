import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld } from '../src/world.js'
import { parseProfile } from '../src/data/profile.js'
import { layout } from '../src/art/landscape.js'
import { palette } from '../src/art/palette.js'
import { viewMonth, plants, sheetForMonth } from '../src/scene.js'
import { seasonForMonth } from '../src/period.js'
import { studiesFor } from '../src/art/impressions.js'
import { cover } from '../src/entry.js'
import { shareURL } from '../src/output.js'

function make(days, login = 'low-tide') {
  return parseProfile({
    login,
    year: 2024,
    days: days.map(([date, count]) => ({ date: '2024-' + date, count })),
  })
}

test('the same daily record reproduces a scene independent of case, import order, and metadata', () => {
  const list = [
    ['01-08', 7],
    ['01-09', 14],
    ['06-11', 13],
    ['12-13', 2],
  ]
  const a = createWorld(make(list))
  const b = createWorld({
    ...make([...list].reverse(), 'LOW-TIDE'),
    stars: 234,
    releases: 10,
    repos: [{ name: 'repo', stars: 234 }],
  })
  assert.equal(a.seed, b.seed)
  assert.deepEqual(a.scene, b.scene)
  assert.deepEqual(layout(a, 2), layout(b, 2))
  assert.equal(a.scene.month, 1)
  assert.equal(a.scene.season, 3)
  assert.equal(a.scene.hour, 16.8)
})

test('moving contributions within one week changes the landscape even at identical totals, peaks, days and streak length', () => {
  const early = createWorld(
    make([
      ['07-01', 9],
      ['07-02', 4],
    ]),
    7,
  )
  const late = createWorld(
    make([
      ['07-05', 9],
      ['07-06', 4],
    ]),
    7,
  )
  for (const key of ['total', 'high', 'active', 'longest']) assert.equal(early[key], late[key])
  assert.equal(early.peaks.length, 1)
  assert.equal(late.peaks.length, 1)
  assert.ok(early.scene.center < late.scene.center)
  assert.notEqual(early.seed, late.seed)
  assert.notDeepEqual(layout(early, 1.9), layout(late, 1.9))
  const distant = createWorld(
    make([
      ['07-01', 9],
      ['07-02', 4],
      ['08-04', 71],
    ]),
    7,
  )
  assert.deepEqual(layout(early, 1.9), layout(distant, 1.9))
})

test('calendar order, quiet gaps and streaks have measurable effects on the rendering', () => {
  const left = layout(createWorld(make([['01-01', 14]])), 2)
  const right = layout(createWorld(make([['12-30', 14]])), 2)
  assert.ok(left.peaks[0].nx + 0.3 < right.peaks[0].nx)
  const concentrated = createWorld(
    make([
      ['05-06', 7],
      ['05-07', 7],
      ['05-08', 7],
      ['05-09', 7],
    ]),
  )
  const separated = createWorld(
    make([
      ['01-01', 7],
      ['04-01', 7],
      ['08-08', 7],
      ['12-29', 7],
    ]),
  )
  assert.equal(concentrated.total, separated.total)
  assert.ok(concentrated.scene.gap > separated.scene.gap)
  assert.ok(concentrated.scene.peakMass > separated.scene.peakMass)
  assert.equal(layout(concentrated, 1.8).falls.length, 1)
  assert.equal(layout(separated, 1.8).falls.length, 0)
})

test('1,024 account names on an identical calendar give distinct compositions even without signatures', () => {
  const base = make([
    ['04-02', 9],
    ['04-06', 2],
    ['04-26', 4],
  ])
  const shapes = new Set()
  for (let i = 0; i < 1024; i++) {
    const w = createWorld({ ...base, login: 'visitor-' + i }, 4)
    const g = layout(w, 2.05)
    // Compare actual scene features, not the login, text or raw random seed.
    const feature = [
      g.sun.x,
      g.sun.y,
      g.lake,
      g.bankX * g.W,
      g.boatX * g.W,
      ...g.peaks.flatMap((q) => [q.x, q.y, q.span]),
    ]
    shapes.add(feature.map(Math.round).join('/'))
  }
  assert.equal(shapes.size, 1024)
})

test('all twelve months retain their own motifs, sky and weather even with no activity and a fixed hour', () => {
  const empty = make([['01-01', 0]])
  const flora = new Set(),
    skies = new Set()
  for (let m = 1; m <= 12; m++) {
    const w = createWorld(empty, m)
    const season = seasonForMonth(m)
    assert.equal(w.scene.season, season)
    assert.equal(w.scene.month, m)
    assert.equal(viewMonth(w, season), m)
    assert.ok(studiesFor(w, { season }).includes(sheetForMonth(m)))
    const p = palette(season, 12, 'ink', w)
    flora.add(p.motif)
    skies.add(p.zenith + '/' + p.water + '/' + p.sun)
    assert.equal(p.motif, plants[m - 1])
    assert.equal(w.high, 0)
    for (const ratio of [0.45, 0.75, 1, 1.78, 3.25]) {
      const g = layout(w, ratio)
      assert.equal(g.falls.length, 0)
      assert.ok(
        g.peaks.every((q) => q.size === 0 && Number.isFinite(q.span) && Number.isFinite(q.weight)),
      )
      assert.ok(g.sun.x > g.W * 0.23 && g.sun.x < g.W * 0.88)
    }
  }
  assert.equal(flora.size, 12)
  assert.equal(skies.size, 12)
  assert.equal(viewMonth(cover, 0), 0)
  assert(!studiesFor(cover, { season: 0 }).includes('ranges'))
})

test('season and lighting overrides survive sharing while automatic scene settings keep clean links', () => {
  const w = createWorld(make([['09-29', 9]]), 9)
  const params = (settings) => new URL(shareURL(w, settings)).searchParams
  const automatic = params({ season: w.scene.season, hour: w.scene.hour })
  assert(!automatic.has('season') && !automatic.has('hour'))
  assert.equal(automatic.get('month'), '9')
  const manual = params({ season: 0, hour: 10 })
  assert.equal(manual.get('season'), 'spring')
  assert.equal(manual.get('hour'), '10.0')
  assert.equal(viewMonth(w, 0), 3)
  assert.equal(viewMonth(w, 1), 6)
  assert.equal(viewMonth(w, 3), 12)
})
