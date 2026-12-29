import assert from 'node:assert/strict'
import test from 'node:test'
import { loadProfile } from '../src/data/index.js'
import { fetchProfile } from '../src/data/node.js'
import { request } from '../src/data/network.js'

const days = Array.from({ length: 366 }, (_, i) => ({
  date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
  count: i === 59 ? 42 : 0,
}))
const calendar = { contributions: days, total: { 2024: 42 } }
const html =
  '<div data-graph-url="/users/test-user/contributions">' +
  days.map((d) => '<rect data-date="' + d.date + '" data-count="' + d.count + '"/>').join('') +
  '</div>'
const reply = (v, headers = {}) => new Response(JSON.stringify(v), { headers })
const stubRepo = { name: 'example', private: false, owner: { login: 'test-user' }, stargazers_count: 21 }

function fixture(t, handler) {
  const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const original = globalThis.fetch
  const storage = {
    getItem(k) {
      return this[k] ?? null
    },
    setItem(k, v) {
      this[k] = String(v)
    },
    removeItem(k) {
      delete this[k]
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  globalThis.fetch = handler
  t.after(() => {
    globalThis.fetch = original
    if (desc) Object.defineProperty(globalThis, 'localStorage', desc)
    else delete globalThis.localStorage
  })
  return storage
}

test('browser cache is scoped by user/year and expires, refresh bypasses cache', async (t) => {
  const calls = []
  const storage = fixture(t, async (url, init) => {
    calls.push({ url, init })
    if (url.startsWith('https://github-contributions-api.jogruber.de/v4/')) return reply(calendar)
    if (url.includes('/releases'))
      return reply([{ draft: false }], { Link: '<https://api.github.com/example?page=14>; rel="last"' })
    return reply([stubRepo], { 'x-ratelimit-remaining': '51' })
  })
  const p = await loadProfile('@test-user', 2024)
  assert.equal(p.total, 42)
  assert.equal(p.releases, 14)
  assert.equal(p.stars, 21)
  assert.equal(p.cached, false)
  assert.equal((await loadProfile('Test-User', 2024)).cached, true)
  assert.equal(calls.length, 3)
  assert.ok(calls.every((c) => c.init.credentials === 'omit' && !c.init.headers?.Authorization))
  assert.equal((await loadProfile('test-user', 2024, { refresh: true })).cached, false)
  assert.equal(calls.length, 6)
  const key = Object.keys(storage).find((k) => k.startsWith('gitink.'))
  const old = JSON.parse(storage[key])
  old.fetchedAt = new Date(Date.now() - 2 * 3600_000).toISOString()
  storage[key] = JSON.stringify(old)
  globalThis.fetch = async () => {
    throw new Error('offline')
  }
  const stale = await loadProfile('test-user', 2024)
  assert.equal(stale.total, 42)
  assert.equal(stale.stale, true)
  assert.equal(stale.cached, true)
  assert.ok(stale.warnings.includes('NETWORK'))
  await assert.rejects(loadProfile('another-user', 2024), { code: 'NETWORK' })
  await assert.rejects(loadProfile('test-user', 2023), { code: 'NETWORK' })
  globalThis.fetch = async () => new Response('', { status: 404 })
  await assert.rejects(loadProfile('test-user', 2024), { code: 'NOT_FOUND' })
})

test('a new browser never substitutes a built-in profile when a lookup fails', async (t) => {
  fixture(t, async () => {
    throw new Error('offline')
  })
  await assert.rejects(loadProfile('xuyuanbao666', 2026), { code: 'NETWORK' })
  await assert.rejects(loadProfile('new-visitor', 2024), { code: 'NETWORK' })
})

test('switching between years reuses fresh project metadata for the same owner', async (t) => {
  let requests = 0
  fixture(t, async (url) => {
    if (url.includes('/v4/')) {
      const year = Number(new URL(url).searchParams.get('y'))
      const items = Array.from({ length: 365 }, (_, i) => ({
        date: new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10),
        count: i === 0 ? year : 0,
      }))
      return reply({ contributions: items })
    }
    requests++
    return reply([stubRepo])
  })
  const first = await loadProfile('test-user', 2022)
  const next = await loadProfile('test-user', 2023)
  assert.equal(first.total, 2022)
  assert.equal(next.total, 2023)
  assert.equal(next.stars, 21)
  assert.equal(first.repoFetchedAt, next.repoFetchedAt)
  assert.equal(requests, 1)
  await loadProfile('test-user', 2023, { refresh: true })
  assert.equal(requests, 2)
})

test('a calendar with all zeroes remains cacheable if repository data is rate limited', async (t) => {
  fixture(t, async (url) =>
    url.startsWith('https://api.github.com/')
      ? new Response('', { status: 403 })
      : reply({ contributions: days.map((d) => ({ date: d.date, count: 0 })) }),
  )
  const p = await loadProfile('test-user', 2024)
  assert.equal(p.total, 0)
  assert.equal(p.stars, null)
  assert.equal(p.releases, null)
  assert.equal(p.days.length, 366)
  assert.ok(p.warnings.includes('REPOS_UNAVAILABLE'))
  const again = await loadProfile('test-user', 2024)
  assert.equal(again.cached, true)
  assert.deepEqual(again.days, p.days)
})

test('truncated repository list and release sampling are explicit', async (t) => {
  let releases = 0
  fixture(t, async (url) => {
    if (url.includes('/v4/')) return reply(calendar)
    if (url.includes('/releases')) {
      releases++
      return reply([])
    }
    return reply([stubRepo, { ...stubRepo, name: 'two' }, { ...stubRepo, name: 'three' }], {
      'x-ratelimit-remaining': '40',
      Link: '<https://api.github.com/x?page=2>; rel="next"',
    })
  })
  const p = await loadProfile('test-user', 2024)
  assert.equal(releases, 2)
  assert.equal(p.repos[2].releases, null)
  assert.equal(p.repoComplete, false)
  assert.equal(p.stars, null)
  assert.equal(p.releases, null)
  assert.ok(p.warnings.includes('REPOS_TRUNCATED'))
})

test('CLI keeps calendar public and limits token to public metadata GraphQL', async (t) => {
  const calls = []
  const item = {
    name: 'public',
    isPrivate: false,
    visibility: 'PUBLIC',
    stargazerCount: 6,
    releases: { totalCount: 2, nodes: [{ isDraft: true }, { isDraft: false }] },
  }
  const repos = { totalCount: 1, nodes: [item, { ...item, isPrivate: true, name: 'hidden' }] }
  fixture(t, async (url, init) => {
    calls.push({ url, init })
    if (url.endsWith('/graphql'))
      return reply({ data: { user: { login: 'test-user', repositories: repos } } })
    return new Response(html)
  })
  const p = await fetchProfile('test-user', 2024, { token: 'fixture-only' })
  assert.equal(p.source, 'github.com')
  assert.equal(p.total, 42)
  assert.equal(p.releases, 1)
  assert.equal(p.stars, 6)
  assert.deepEqual(
    p.repos.map((r) => r.name),
    ['public'],
  )
  assert.equal(calls.length, 2)
  const [graph] = calls.filter((c) => c.url === 'https://api.github.com/graphql')
  assert.equal(graph.init.headers.Authorization, 'Bearer fixture-only')
  assert.equal(graph.init.redirect, 'error')
  assert.match(graph.init.body, /privacy: PUBLIC/)
  assert.match(graph.init.body, /ownerAffiliations: OWNER/)
  const [web] = calls.filter((c) => c.url.startsWith('https://github.com/'))
  assert.equal(web.init.headers.Authorization, undefined)
  assert.equal(web.init.credentials, 'omit')
  assert.ok(!JSON.stringify(p).includes('fixture-only'))
})

test('restricted Actions token falls back to credential-free REST, never mirrored calendar HTML', async (t) => {
  const calls = []
  fixture(t, async (url, init) => {
    calls.push({ url, init })
    if (url.endsWith('/graphql')) return reply({ errors: [{ message: 'restricted' }] })
    if (url.includes('/users/test-user/repos')) return reply([stubRepo])
    return new Response(html)
  })
  const p = await fetchProfile('test-user', 2024, { token: 'fixture-only' })
  assert.equal(p.stars, 21)
  assert.equal(p.releases, null)
  assert.equal(p.repoSource, 'api.github.com')
  assert.ok(calls.every((c) => ['github.com', 'api.github.com'].includes(new URL(c.url).host)))
  assert.equal(calls.filter((c) => c.init.headers?.Authorization).length, 1)
})

test('aborted, timed out, unavailable, limited, invalid and missing calendars do not become zeroes', async (t) => {
  fixture(
    t,
    async (url, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      }),
  )
  const controller = new AbortController()
  const pending = loadProfile('test-user', 2024, { signal: controller.signal })
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  await assert.rejects(fetchProfile('test-user', 2024, { signal: controller.signal }), {
    name: 'AbortError',
  })
  await assert.rejects(request('https://example.test', { timeout: 5 }), { code: 'TIMEOUT' })
  for (const [status, code] of [
    [500, 'NETWORK'],
    [429, 'RATE_LIMIT'],
    [404, 'NOT_FOUND'],
    [200, 'INVALID_DATA'],
  ]) {
    globalThis.fetch = async () => new Response('broken', { status })
    await assert.rejects(loadProfile('test-user', 2024), { code })
  }
})
