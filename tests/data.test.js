import assert from 'node:assert/strict'
import test from 'node:test'
import { demoProfile } from '../src/data/demo.js'
import { parseProfile } from '../src/data/profile.js'
import { normalize, validYear, validLogin } from '../src/data/profile.js'

test('the bundled calendar is a real, reproducible snapshot, independent of timezone', () => {
  const p = demoProfile
  assert.equal(p.source, 'snapshot')
  assert.equal(p.login, 'xuyuanbao666')
  assert.equal(p.year, 2026)
  assert.equal(p.through, '2026-12-29')
  assert.equal(p.days.length, 363)
  assert.equal(p.total, 451)
  assert.equal(
    p.days.reduce((a, d) => a + d.count, 0),
    p.total,
  )
  assert.equal(p.days.find((d) => d.date === '2026-07-09').count, 114)
  assert.equal(p.repos.length, 19)
  assert.equal(p.stars, 6)
  assert.equal(p.releases, 75)
  assert.deepEqual(parseProfile(JSON.stringify(p)), { ...p, source: 'import', repoSource: 'import' })
})

test('import sorts, includes leap days, handles multiple years and preserves exact zeros', () => {
  const input = {
    total: { 2023: 5, 2024: 32, 2025: 0 },
    contributions: [
      { date: '2024-12-31', count: 2 },
      { date: '2025-01-01', count: 0 },
      { date: '2024-02-29', count: 30 },
      { date: '2023-12-31', count: 5 },
    ],
  }
  const p = parseProfile(input, '@OctoCat', '2024')
  assert.equal(p.total, 32)
  assert.equal(p.login, 'OctoCat')
  assert.equal(p.days.length, 366)
  assert.equal(p.days[59].count, 30)
  assert.equal(p.days[60].date, '2024-03-01')
  assert.equal(p.days.at(-1).count, 2)
  assert.equal(parseProfile(input).year, 2025)
  assert.equal(parseProfile(input).total, 0)
  assert.throws(() => parseProfile(input, 'octocat', 2022), { code: 'NO_DATA' })
})

test('GitHub HTML joins out-of-order tooltips by id, never by colour level', () => {
  const html = [
    '<div data-graph-url="/users/OctoCat/contributions">',
    '<td data-date="2024-02-29" id="a" data-level="4"></td>',
    '<td id="b" data-level="0" data-date="2024-03-01"></td>',
    '<rect data-date="2024-01-01" data-count="2"/>',
    '<tool-tip for="b">No contributions on March 1st.</tool-tip>',
    '<tool-tip for="a">1,120 contributions on February 29th.</tool-tip>',
    '</div>',
  ].join('')
  const p = parseProfile(html, 'ignored')
  assert.equal(p.login, 'OctoCat')
  assert.equal(p.total, 1122)
  assert.equal(p.days[59].count, 1120)
  assert.throws(() => parseProfile(html.replace('for="a"', 'for="c"')), { code: 'INVALID_DATA' })
})

test('GitHub GraphQL imports only daily quantities', () => {
  const user = {
    login: 'octocat',
    contributionsCollection: {
      contributionCalendar: {
        weeks: [{ contributionDays: [{ date: '2024-01-03', contributionCount: 5 }] }],
      },
    },
  }
  const p = parseProfile({ data: { user } })
  assert.equal(p.login, 'octocat')
  assert.equal(p.days[2].count, 5)
  assert.equal(p.total, 5)
  assert.equal(p.stars, null)
  assert.equal(p.releases, null)
})

test('bad dates, duplicates, ambiguous counts, malformed imports and inflated totals are refused', () => {
  const valid = { date: '2024-02-29', count: 3 }
  for (const input of [
    [{ ...valid, date: '2023-02-29' }],
    [{ ...valid, date: '2024-02-31' }],
    [{ ...valid, date: '2024-2-9' }],
    [valid, valid],
    [null],
    [true],
    [{ ...valid, count: -1 }],
    [{ ...valid, count: 0.5 }],
    [{ ...valid, count: '4' }],
    [{ ...valid, count: Number.MAX_SAFE_INTEGER }],
    { total: 1, days: [valid] },
    { days: [valid], through: '2025-01-02' },
    '<script>throw Error(1)</script>',
    '{',
    true,
    null,
  ])
    assert.throws(() => parseProfile(input), { code: 'INVALID_DATA' })
  assert.throws(() => parseProfile([]), { code: 'NO_DATA' })
  assert.throws(() => normalize([valid], 'test', 2024, 'github.com'), { code: 'INVALID_DATA' })
})

test('invalid logins and years are refused before building a URL', () => {
  assert.equal(validLogin(' @abcd-123 '), 'abcd-123')
  for (const value of [
    null,
    '',
    'user.name',
    'a--b',
    '-abc',
    'abc-',
    'x'.repeat(40),
    'aa/b',
    '<html>',
    'https://github.com/user',
  ]) {
    assert.throws(() => validLogin(value), { code: 'INVALID_LOGIN' })
  }
  for (const value of [null, '', 2007, '2024.0', [], { year: 2022 }, new Date().getUTCFullYear() + 1]) {
    assert.throws(() => validYear(value), { code: 'INVALID_YEAR' })
  }
})

test('import never returns unrecognized fields, private repositories or injected totals', () => {
  const profile = parseProfile({
    login: 'octocat',
    days: [{ date: '2024-01-01', count: 4 }],
    token: 'test-only',
    stars: 150,
    releases: 500,
    repoComplete: true,
    repos: [
      { name: 'one', stars: 10, releases: null, extra: true },
      { name: 'private-one', private: true, stars: 100 },
      { name: 'internal-one', visibility: 'INTERNAL', stars: 40 },
    ],
  })
  assert.equal(profile.token, undefined)
  assert.equal(profile.stars, 10)
  assert.equal(profile.releases, null)
  assert.deepEqual(profile.repos, [{ name: 'one', stars: 10, releases: null }])
})
