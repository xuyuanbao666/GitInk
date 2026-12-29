// Browser and CLI share this boundary. Never inject imported HTML into the DOM.
const DAY = 86_400_000
const MAX_SIZE = 4 * 1024 * 1024
const DATE = /^\d{4}-\d{2}-\d{2}$/
const iso = (date) => new Date(date).toISOString().slice(0, 10)

export function fail(code, message) {
  return Object.assign(new Error(message), { code })
}

const malformed = () => fail('INVALID_DATA', 'Invalid or incomplete GitHub contribution data.')

export function validLogin(value) {
  const login = typeof value === 'string' ? value.trim().replace(/^@/, '') : ''
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(login)) {
    throw fail('INVALID_LOGIN', 'Enter a GitHub username, without a URL.')
  }
  return login
}

export function validYear(value, lastYear = new Date().getUTCFullYear()) {
  const year = Number(value)
  if (
    !['string', 'number'].includes(typeof value) ||
    !/^\d{4}$/.test(value) ||
    year < 2008 ||
    year > lastYear
  ) {
    throw fail('INVALID_YEAR', 'Choose a year between 2008 and the current UTC year.')
  }
  return year
}

function validDate(date) {
  if (
    typeof date !== 'string' ||
    !DATE.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    iso(date) !== date
  )
    throw malformed()
  return date
}

function count(value) {
  if (!Number.isSafeInteger(value) || value < 0 || value > 1e10) throw malformed()
  return value
}

// A cell's colour/level cannot tell us how many contributions were made.
// Join by id: the document is arranged by weekday, not chronologically.
function readHtml(text) {
  const tooltips = new Map()
  for (const match of text.matchAll(/<tool-tip\b([^>]*)>([^<]{1,250})<\/tool-tip>/gi)) {
    const id = /\sfor=["']([^"']+)["']/i.exec(match[1])?.[1]
    const amount = /^\s*(No|[\d,]+)\s+contributions?\b/i.exec(match[2])?.[1]
    if (id && amount) tooltips.set(id, /^no$/i.test(amount) ? 0 : Number(amount.replaceAll(',', '')))
  }
  const days = []
  for (const [tag] of text.matchAll(/<(?:td|rect)\b[^>]*>/gi)) {
    const date = /\sdata-date=["']([^"']+)["']/i.exec(tag)?.[1]
    if (!date) continue
    const id = /\sid=["']([^"']+)["']/i.exec(tag)?.[1]
    const amount = /\sdata-count=["'](\d+)["']/i.exec(tag)?.[1]
    days.push({ date, count: amount === undefined ? tooltips.get(id) : Number(amount) })
  }
  const login = /data-graph-url=["']\/users\/([^/"']+)\/contributions/i.exec(text)?.[1]
  if (!days.length) throw malformed()
  return { login, days }
}

function decode(input) {
  if (typeof input === 'string') {
    if (input.length > MAX_SIZE) throw malformed()
    const text = input.trim()
    if (text.startsWith('<')) return readHtml(text)
    try {
      input = JSON.parse(text)
    } catch {
      throw malformed()
    }
  }
  if (Array.isArray(input)) return { days: input }
  if (!input || typeof input !== 'object') throw malformed()
  const user = input.data?.user
  const calendar = user?.contributionsCollection?.contributionCalendar ?? input.contributionCalendar
  if (Array.isArray(calendar?.weeks)) {
    return { login: user?.login, days: calendar.weeks.flatMap((w) => w?.contributionDays ?? []) }
  }
  return input
}

export function repoMetadata(rows, complete, repoSource) {
  if (rows == null) {
    return { repos: [], repoComplete: false, repoSource: null, stars: null, releases: null }
  }
  if (!Array.isArray(rows) || rows.length > 100) throw malformed()
  const repos = []
  const names = new Set()
  for (const item of rows) {
    if (
      item?.private ||
      item?.isPrivate ||
      (item?.visibility && item.visibility !== 'public' && item.visibility !== 'PUBLIC')
    )
      continue
    if (
      typeof item?.name !== 'string' ||
      !/^[a-z\d_.-]{1,100}$/i.test(item.name) ||
      item.name === '.' ||
      item.name === '..' ||
      names.has(item.name.toLowerCase())
    )
      throw malformed()
    names.add(item.name.toLowerCase())
    const stars = count(item.stars ?? item.stargazers_count)
    const releases = item.releases == null ? null : count(item.releases)
    repos.push({ name: item.name, stars, releases })
  }
  const sum = (key) =>
    complete && repos.every((r) => r[key] != null) ? repos.reduce((n, r) => n + r[key], 0) : null
  return { repos, repoComplete: !!complete, repoSource, stars: sum('stars'), releases: sum('releases') }
}

export function normalize(input, fallbackLogin, requestedYear, source = 'import') {
  const raw = decode(input)
  const days = raw.days ?? raw.contributions
  if (!Array.isArray(days) || days.length > 50_000) throw malformed()
  if (!days.length) throw fail('NO_DATA', 'No daily contribution records were found.')
  const login = validLogin(raw.login ?? raw.username ?? fallbackLogin ?? 'local')
  const online = source === 'github.com' || source === 'github-contributions-api.jogruber.de'
  if (online && login.toLowerCase() !== fallbackLogin.toLowerCase()) throw malformed()
  const seen = new Map()
  let latest = ''
  for (const item of days) {
    const date = validDate(item?.date)
    if (seen.has(date)) throw malformed()
    seen.set(date, count(item.count ?? item.contributionCount))
    if (date > latest) latest = date
  }
  // The fixed offline snapshot should also boot on devices with an unset clock.
  const now = source === 'snapshot' ? raw.fetchedAt : new Date().toISOString()
  const year = validYear(requestedYear ?? raw.year ?? latest.slice(0, 4), Number(now.slice(0, 4)))
  const start = year + '-01-01'
  const end = year + '-12-31'
  const today = now.slice(0, 10)
  const through = online || raw.through == null ? (end < today ? end : today) : validDate(raw.through)
  if (through < start || through > end || through > today) throw malformed()
  const normalized = []
  let total = 0
  let recorded = 0
  const last = Date.parse(through)
  for (let t = Date.parse(start); t <= last; t += DAY) {
    const date = iso(t)
    const value = seen.get(date)
    if (value !== undefined) recorded++
    total += value ?? 0
    normalized.push({ date, count: value ?? 0 })
  }
  if (!recorded) throw fail('NO_DATA', 'No contributions calendar for this year.')
  // Partial remote responses must not turn outages into invented zero days.
  if (online && recorded !== normalized.length) throw malformed()
  const expected = typeof raw.total === 'object' ? raw.total?.[year] : raw.total
  if (expected != null && count(expected) !== total) throw malformed()
  const fetchedAt =
    !online && typeof raw.fetchedAt === 'string' && Number.isFinite(Date.parse(raw.fetchedAt))
      ? new Date(raw.fetchedAt).toISOString()
      : now
  return {
    login,
    year,
    total,
    days: normalized,
    through,
    source,
    fetchedAt,
    ...repoMetadata(online ? null : raw.repos, raw.repoComplete === true, source),
    cached: false,
    stale: false,
    warnings: [],
  }
}

/** Read a saved GitInk profile, public calendar HTML, daily JSON or GitHub GraphQL response. */
export function parseProfile(input, login, year) {
  return normalize(input, login, year)
}
