import { normalize, repoMetadata, validLogin, validYear } from './profile.js'
import { checkAbort, request, publicRepositories, withMetadata } from './network.js'
import snapshot from './snapshot.js'

export { parseProfile } from './profile.js'
export const demoProfile = normalize(snapshot, undefined, undefined, 'snapshot')

export const calendarHost = 'github-contributions-api.jogruber.de'
const CACHE = 'gitink.calendar.v1.'
const FRESH = 60 * 60 * 1000
const KEEP = 30 * 24 * FRESH
const keyFor = (login, year) => CACHE + login.toLowerCase() + '.' + year

function readCache(login, year) {
  try {
    const raw = JSON.parse(localStorage.getItem(keyFor(login, year)))
    if (raw?.login.toLowerCase() !== login.toLowerCase() || raw.year !== year) return
    const age = Date.now() - Date.parse(raw.fetchedAt)
    if (!Number.isFinite(age) || age < 0 || age >= KEEP) return
    const item = normalize(raw, login, year, 'cache')
    item.source = calendarHost
    item.repoSource = raw.repoSource === 'api.github.com' ? 'api.github.com' : null
    if (item.repoSource) item.repoFetchedAt = raw.repoFetchedAt ?? item.fetchedAt
    item.warnings = ['REPOS_UNAVAILABLE', 'REPOS_TRUNCATED', 'RELEASES_PARTIAL'].filter(
      (code) => Array.isArray(raw.warnings) && raw.warnings.includes(code),
    )
    item.cached = true
    item.stale = age >= FRESH
    return item
  } catch {
    /* Disabled storage, invalid or expired data. */
  }
}

// The repositories describe today's public projects regardless of the calendar year.
// Reusing fresh metadata keeps browsing several years within the anonymous API quota.
function recentRepos(login) {
  try {
    const prefix = keyFor(login, '')
    let newest
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue
      const item = JSON.parse(localStorage.getItem(key))
      if (item?.repoSource !== 'api.github.com' || item.login.toLowerCase() !== login.toLowerCase())
        continue
      const age = Date.now() - Date.parse(item.repoFetchedAt)
      if (!(age >= 0 && age < FRESH) || (newest && newest.age <= age)) continue
      newest = { age, item }
    }
    if (newest) {
      const { repos, repoComplete, repoFetchedAt } = newest.item
      return { ...repoMetadata(repos, repoComplete === true, 'api.github.com'), repoFetchedAt }
    }
  } catch {
    /* Fetch directly when cached metadata cannot be read. */
  }
}

function cache(profile) {
  try {
    const key = keyFor(profile.login, profile.year)
    // Store non-zero entries only. A schema-specific key avoids collisions with other Pages sites.
    const days = profile.total ? profile.days.filter((d) => d.count) : profile.days.slice(0, 1)
    const data = JSON.stringify({ ...profile, days })
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(CACHE) && k !== key)
    const items = keys
      .map((k) => {
        try {
          return [k, Date.parse(JSON.parse(localStorage.getItem(k))?.fetchedAt) || 0]
        } catch {
          return [k, 0]
        }
      })
      .sort((a, b) => b[1] - a[1])
    items.forEach(([k, date], i) => {
      if (i >= 15 || Date.now() - date >= KEEP) localStorage.removeItem(k)
    })
    localStorage.setItem(key, data)
  } catch {
    /* Storage is optional. */
  }
}

async function calendar(login, year, signal, refresh) {
  // github.com calendar HTML has no cross-origin sharing. Use this public mirror in browsers only.
  const url = 'https://' + calendarHost + '/v4/' + login + '?y=' + year
  const { body } = await request(url, { signal, cache: refresh ? 'reload' : 'default' })
  return normalize(body, login, year, calendarHost)
}

/** Fetch a calendar by its public login, preserving a same-user copy for outages. */
export async function loadProfile(
  login,
  year = new Date().getUTCFullYear(),
  { signal, refresh = false } = {},
) {
  checkAbort(signal)
  login = validLogin(login)
  year = validYear(year)
  const existing = readCache(login, year)
  if (!refresh && existing && !existing.stale) return existing
  const control = new AbortController()
  const abort = () => control.abort()
  signal?.addEventListener('abort', abort, { once: true })
  try {
    const recent = refresh ? null : recentRepos(login)
    const data = await withMetadata(
      calendar(login, year, control.signal, refresh),
      recent ? Promise.resolve(recent) : publicRepositories(login, control.signal),
      control.signal,
    )
    checkAbort(signal)
    if (data.repoSource && !data.repoFetchedAt) data.repoFetchedAt = data.fetchedAt
    cache(data)
    return data
  } catch (error) {
    checkAbort(signal)
    const fallback =
      existing ??
      (keyFor(login, year) === keyFor(demoProfile.login, demoProfile.year) ? demoProfile : null)
    if (fallback && ['NETWORK', 'TIMEOUT', 'RATE_LIMIT'].includes(error?.code)) {
      return { ...fallback, stale: true, warnings: [...fallback.warnings, error.code] }
    }
    throw error
  } finally {
    abort()
    signal?.removeEventListener('abort', abort)
  }
}
