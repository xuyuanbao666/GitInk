import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demoProfile, parseProfile } from '../src/data/index.js'
import { createWorld } from '../src/world.js'
import { shareURL, snippets } from '../src/output.js'
import {
  monthNumber,
  seasonForMonth,
  periodKey,
  periodTitle,
  metrics,
  summaryLine,
} from '../src/period.js'

test('month values are calendar months, while an omitted month means the whole year', () => {
  assert.deepEqual(
    [undefined, '', null, 0, '01', 2, '09', 10, '11', '12'].map(monthNumber),
    [0, 0, 0, 0, 1, 2, 9, 10, 11, 12],
  )
  for (const invalid of ['0', '13', -1, 1.1, 'Jan', '007', '1e1', ' 3', true, [], [2], {}])
    assert.throws(() => monthNumber(invalid), { code: 'INVALID_MONTH' })
  assert.deepEqual(
    Array.from({ length: 12 }, (_, i) => seasonForMonth(i + 1)),
    [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3],
  )
})

test('the 12 monthly pages conserve every day and contribution in the annual snapshot', () => {
  const annual = createWorld(demoProfile)
  const months = annual.months.map((_, i) => createWorld(demoProfile, i + 1))
  assert.deepEqual(
    months.flatMap((w) => w.days),
    annual.days,
  )
  assert.deepEqual(
    months.map((w) => w.total),
    annual.months,
  )
  assert.equal(
    months.reduce((n, w) => n + w.active, 0),
    annual.active,
  )
  assert.equal(new Set([annual, ...months].map((w) => w.seed)).size, 13)
  for (const w of months) {
    assert.equal(
      w.peaks.reduce((n, p) => n + p.value, 0),
      w.total,
    )
    assert.ok(w.peaks.every((p) => p.from >= w.from && p.from <= p.to && p.to <= w.through))
  }
  assert.deepEqual(
    [annual.longest, annual.streakStart, annual.streakEnd],
    [6, '2026-11-29', '2026-12-04'],
  )
  assert.equal(months[10].longest, 4)
  assert.equal(months[11].longest, 4)
  assert.deepEqual(
    [months[11].partial, months[11].days.length, months[11].through],
    [true, 29, '2026-12-29'],
  )
  assert.equal(months[6].partial, false)
})

test('a leap day and a week crossing into March are split by the UTC date', () => {
  const p = parseProfile({
    login: 'leap',
    through: '2024-03-03',
    days: [
      { date: '2024-02-28', count: 3 },
      { date: '2024-02-29', count: 7 },
      { date: '2024-03-01', count: 8 },
      { date: '2024-03-03', count: 2 },
    ],
  })
  const a = createWorld(p),
    b = createWorld(p, 2),
    c = createWorld(p, 3)
  assert.deepEqual([a.longest, b.longest, c.longest], [3, 2, 1])
  assert.equal(b.days.length, 29)
  assert.equal(b.peaks[0].to, '2024-02-29')
  assert.equal(c.peaks[0].from, '2024-03-01')
  assert.equal(c.lastMonth, 3)
  assert.equal(c.days.length, 3)
  assert.deepEqual([a.total, b.total, c.total], [20, 10, 10])
  assert.equal(a.peaks.length, 1)
  assert.equal(b.idleDays, 0)
  assert.equal(b.busiest.date, '2024-02-29')
  assert.match(summaryLine(a, true), /2 个月并列/)
  assert.throws(() => createWorld(p, 4), { code: 'FUTURE_MONTH' })
})

test('empty, partial, single-day and tied periods avoid invented peak dates', () => {
  const p = parseProfile({
    days: [
      { date: '2024-01-06', count: 1 },
      { date: '2024-02-01', count: 1 },
      { date: '2024-02-04', count: 1 },
      { date: '2024-02-05', count: 2 },
      { date: '2024-02-09', count: 2 },
    ],
    through: '2024-04-12',
  })
  const jan = createWorld(p, 1),
    feb = createWorld(p, 2),
    mar = createWorld(p, 3),
    apr = createWorld(p, 4)
  assert.match(summaryLine(jan, false), /only active day/)
  assert.match(summaryLine(feb, true), /2 天并列/)
  assert.equal(feb.busiestTies, 2)
  assert.equal(mar.empty, true)
  assert.equal(mar.idleDays, 31)
  assert.equal(apr.idleDays, 12)
  assert.equal(apr.streakStart, null)
  assert.equal(apr.busiest, null)
  assert.deepEqual(
    metrics(apr, true).map(([n]) => n),
    ['0', '0', '0'],
  )
  assert.match(summaryLine(mar, true), /这个月没有贡献/)
  assert.match(summaryLine(apr, true), /截至 4 月 12 日/)
})

test('public, example, painting, flight, and Action links preserve the chosen month', () => {
  const w = createWorld(demoProfile, 7)
  const opts = { style: 'ink', season: 1, hour: 16.8 }
  const publicLink = new URL(shareURL(w, opts))
  assert.equal(publicLink.searchParams.get('user'), w.login)
  assert.equal(publicLink.searchParams.get('year'), '2026')
  assert.equal(publicLink.searchParams.get('month'), '7')
  assert(!publicLink.searchParams.has('season'))
  const example = new URL(shareURL(w, { ...opts, sample: true }))
  assert(!example.searchParams.has('user'))
  assert(!example.searchParams.has('year'))
  assert.equal(example.searchParams.get('month'), '7')
  const paint = new URL(shareURL(w, { ...opts, season: 3, painting: true }))
  assert.equal(paint.searchParams.get('season'), 'winter')
  assert.equal(paint.searchParams.get('view'), 'painting')
  const flight = new URL(shareURL(w, opts, true))
  assert.equal(flight.searchParams.get('month'), '7')
  assert.equal(flight.searchParams.get('fly'), '1')
  assert.match(snippets(w, opts, false).yaml, /month: '7'/)
  assert.doesNotMatch(snippets(createWorld(demoProfile), opts, false).yaml, /month:/)
  assert.doesNotMatch(snippets(w, opts, true).md, /user=|month=/)
})

test('the web recap and prints share period names, numbers and most active day', () => {
  const annual = createWorld(demoProfile),
    jul = createWorld(demoProfile, '07')
  assert.equal(periodKey(annual), '2026')
  assert.equal(periodKey(jul), '2026-07')
  assert.equal(periodTitle(jul, false), 'Jul 2026 in review')
  assert.equal(periodTitle(annual, true), '2026 年度总结')
  assert.deepEqual(
    metrics(jul, true).map(([n]) => n),
    ['188', '3', '3'],
  )
  assert.match(summaryLine(annual, true), /7 月.*188.*42%/)
  assert.match(summaryLine(jul, false), /Jul 9.*114/)
})
