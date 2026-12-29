import { bounds } from './period.js'
import { describeScene } from './scene.js'
// A landscape is reproducible. Geometry depends only on the login, year and public activity.
const DAY = 86400000
export const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x))
export function hash(value) {
  let x = 2166136261
  for (const c of String(value)) x = Math.imul(x ^ c.codePointAt(0), 16777619)
  return x >>> 0
}
export function random(seed) {
  let s = seed >>> 0
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
}
export const iso = (time) => new Date(time).toISOString().slice(0, 10)
export function createWorld(profile, month = 0) {
  const { login, year, repos = [], stars, releases } = profile
  const period = bounds(profile, month)
  const first = Date.parse(period.from)
  const through = Date.parse(period.through)
  const days = profile.days.filter((day) => day.date >= period.from && day.date <= period.through)
  const all = new Map()
  const months = Array(12).fill(0)
  for (const { date, count } of profile.days) {
    if (date <= period.cutoff) months[Number(date.slice(5, 7)) - 1] += count
  }
  let streakStart = null,
    streakEnd = null,
    busiestTies = 0,
    firstActive = null,
    lastActive = null
  const elapsed = (through - first) / DAY + 1
  const extent = Date.UTC(year, period.month || 12, 1) - first
  const account = hash([...login.toLowerCase()].reverse().join(''))
  const series = [login.toLowerCase(), period.from, period.month]
  let quiet = 0
  let active = 0,
    total = 0,
    chain = 0,
    longest = 0,
    prev = 0,
    busiest = null
  for (const { date, count } of days) {
    if (!count) continue
    const day = Date.parse(date)
    series.push(date + '=' + count)
    quiet = Math.max(quiet, (day - (prev || first - DAY)) / DAY - 1)
    const monday = day - ((new Date(day).getUTCDay() + 6) % 7) * DAY
    if (!all.has(monday))
      all.set(monday, {
        from: iso(Math.max(first, monday)),
        to: iso(Math.min(through, monday + 6 * DAY)),
        days: 0,
        value: 0,
        streak: 0,
        position: 0,
        pattern: 0,
        busiest: 0,
      })
    const w = all.get(monday)
    active++
    total += count
    chain = prev + DAY === day ? chain + 1 : 1
    prev = day
    if (chain > longest) {
      longest = chain
      streakStart = iso(day - (chain - 1) * DAY)
      streakEnd = date
    }
    firstActive ??= date
    lastActive = date
    if (!busiest || count > busiest.count) {
      busiest = { date, count }
      busiestTies = 1
    } else if (count === busiest.count) busiestTies++
    w.days++
    w.position += ((day - first + DAY * 0.5) / extent) * count
    w.pattern = hash(w.pattern + '|' + date + '|' + count)
    w.busiest = Math.max(w.busiest, count)
    w.value += count
    w.streak = Math.max(chain, w.streak)
  }
  const peaks = Array.from(all.values())
  const high = Math.max(0, ...peaks.map((p) => p.value))
  const maxIndex = peaks.findIndex((p) => p.value === high)
  const idleDays = prev ? Math.max(0, (through - prev) / DAY) : (through - first) / DAY + 1
  for (const p of peaks) {
    p.height = Math.sqrt(p.value / high)
    p.position /= p.value
  }
  quiet = Math.max(quiet, idleDays)
  const seed = hash(series.join('/'))
  const identity = random(hash('brush/' + account))
  const scene = describeScene({
    month: period.month,
    months,
    total,
    active,
    longest,
    peaks,
    high,
    elapsed,
    quiet,
    signature: random(seed),
    identity,
  })
  // Leave a single quiet hill for navigation through an empty year. It never counts as activity.
  if (!peaks.length)
    peaks.push({
      from: iso(first),
      to: iso(through),
      days: 0,
      value: 0,
      height: 0,
      streak: 0,
      position: 0.5,
      busiest: 0,
      pattern: 0,
    })
  return {
    login,
    year,
    ...period,
    days,
    streakStart,
    streakEnd,
    busiestTies,
    firstActive,
    lastActive,
    seed,
    scene,
    peaks,
    high,
    maxIndex,
    active,
    total,
    longest,
    idleDays,
    months,
    busiest,
    repos,
    stars,
    releases,
    empty: !total,
    knownStars: stars ?? repos.reduce((n, r) => n + (r.stars || 0), 0),
    knownReleases: releases ?? repos.reduce((n, r) => n + (r.releases || 0), 0),
  }
}

export function seasonOf(date = new Date()) {
  return Math.floor(((date.getMonth() + 10) % 12) / 3)
}
export function daylight(hour) {
  const x = clamp(Math.min(hour - 4.6, 19.4 - hour) / 2.45)
  return x * x * (3 - 2 * x)
}
export function calendarSeal(year) {
  return '甲乙丙丁戊己庚辛壬癸'[(year - 4) % 10] + '子丑寅卯辰巳午未申酉戌亥'[(year - 4) % 12]
}
export function chapter(hour) {
  return hour < 5 || hour >= 19.4 ? 3 : hour < 8.2 ? 0 : hour < 15 ? 1 : 2
}
