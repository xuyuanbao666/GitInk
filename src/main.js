import './panels.css'
import './paper.css'
import './review.css'
import './entry.css'
import './album.css'
import { cover, mountEntry } from './entry.js'
import { monthNumber, periodTitle, seasonForMonth, periodLabel } from './period.js'
import { mountReview } from './review.js'
import { loadProfile, parseProfile } from './data/index.js'
import { createWorld, calendarSeal, chapter, clamp, seasonOf } from './world.js'
import { icon, icons } from './icons.js'
import { t, l, by, fmt, hours, seasons, countLabel, daysLabel, setLanguage, language } from './i18n.js'
import { Nature } from './nature.js'
import { Viewer } from './viewer.js'
import { panels } from './panels.js'
import { Studio } from './art/studio.js'

const root = by('app'),
  dialog = by('dialog'),
  canvas = by('painting'),
  flag = document.querySelector('.flag')
const query = new URL(location.href).searchParams
const wantsPainting =
  query.get('view') === 'scroll' || query.get('view') === 'painting' || query.has('fly')

let initialMonth = 0,
  periodNotice = ''
try {
  initialMonth = monthNumber(query.get('month'))
} catch {
  periodNotice = 'INVALID_MONTH'
}
let yearSeason = null
let pinnedHour = query.has('hour') && Number.isFinite(Number(query.get('hour')))
const systemReduced = matchMedia('(prefers-reduced-motion: reduce)')
const pref = (k, v) => {
  try {
    if (v != null) localStorage.setItem('gitink.v1.' + k, v)
    return localStorage.getItem('gitink.v1.' + k)
  } catch {
    return null
  }
}
const qSeason = seasons.indexOf(query.get('season')),
  hour = Number(query.get('hour'))
const opts = {
  style: query.get('style') === 'mineral' ? 'mineral' : 'ink',
  season: qSeason < 0 ? 0 : qSeason,
  hour: query.has('hour') && Number.isFinite(hour) ? clamp(hour, 0, 23.9) : 16.8,
  quality:
    pref('quality') ||
    (matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency < 5 ? 'low' : 'high'),
  reducedMotion: pref('motion') ? pref('motion') === '1' : systemReduced.matches,
}
let arrival = /^([1-9]|[1-4][0-9]|5[0-4])$/.test(query.get('fly')) ? Number(query.get('fly')) : 0
let localTime = false,
  lastSync = -1,
  cycle = false,
  saveTime = 0,
  lastPaperHour = opts.hour,
  resizing,
  toastTimer,
  request,
  activeRequest = 0,
  initial = true,
  queuedNotice = '',
  lastPointer = 0
const nature = new Nature()
const toast = (s, ms = 3050) => {
  clearTimeout(toastTimer)
  by('toast').textContent = s
  by('toast').hidden = false
  toastTimer = setTimeout(() => (by('toast').hidden = true), ms)
}
function status(msg = '') {
  by('track').textContent = msg
  by('track').hidden = !msg
}
const state = {
  get busy() {
    return Boolean(request) || studio.world !== this.world
  },
  profile: null,
  world: cover,
  showReview: setReview,
  settings: opts,
  selection: 0,
  query: lookup,
  select,
  setting,
  clear,
  audio,
  nature,
  reset,
}
const viewer = (state.viewer = new Viewer(
  opts,
  toast,
  (index) => {
    sync()
    select(index, false)
    redraw({ instant: true })
  },
  clear,
))
const menu = panels(state)
const entry = mountEntry({
  menu,
  query,
  month: initialMonth,
  flight: !!arrival,
  painting: wantsPainting,
  submit: (login, year) => lookup(login, year, false, initialMonth),
  cancel: cancelRequest,
})
const syncReview = mountReview({
  onMonth: selectMonth,
  openCalendar: menu.story,
  edit: menu.editor,
  save: menu.exportReport,
  album: menu.exportAlbum,
  openPainting: () => setReview(false),
  view: () => setReview(true),
})
const studio = new Studio(canvas, ready, (e) => {
  console.error(e)
  root.classList.add('ready')
  if (studio.image && studio.profile) {
    state.profile = studio.profile
    state.world = studio.world
    state.selection = Math.max(state.world.maxIndex, 0)
    Object.assign(opts, studio.settings)
    sync(true)
    lockData(false)
  }
  status()
  toast(t('renderError'), 6000)
})
function ready(st) {
  if (st.world !== state.world) return
  st.profile = state.profile
  root.classList.add('ready')
  if (!state.profile) return
  if (!request) {
    status()
    lockData(false)
  }
  updatePin()
  if (queuedNotice) {
    toast(queuedNotice, 5000)
    queuedNotice = ''
  }
  if (
    initial &&
    query.get('view') === 'scroll' &&
    !request &&
    !arrival &&
    !dialog.open &&
    !by('toast').textContent
  )
    clear(true, true)
  if (initial && !request) settingsIntoURL()
  initial = false
  if (arrival && dialog.open) {
    dialog.addEventListener(
      'close',
      () => {
        if (arrival && studio.world === state.world) ready(studio)
      },
      { once: true },
    )
    return
  }
  if (arrival && !request && !dialog.open) {
    const index = Math.min(arrival, st.world.peaks.length) - 1
    arrival = 0
    viewer.launch(st.world, index).then(() => {
      if (viewer.active && query.get('view') === 'scroll') clear(true, true)
    })
  }
}
function redraw(flags) {
  if (!viewer.active) studio.request(state.world, opts, flags)
  else if (viewer.paused) viewer.step(0)
}
function setReview(review) {
  if (!state.profile || viewer.active || viewer.loading) return
  root.classList.toggle('reviewing', review)
  flag.hidden = true
  closeClock()
  if (review) {
    cycle = false
    localTime = false
  }
  window.scrollTo(0, 0)
  sync()
  redraw({ instant: true })
}
function selectMonth(month) {
  if (
    !state.profile ||
    request ||
    viewer.active ||
    viewer.loading ||
    month === state.world.month ||
    month > state.world.lastMonth
  )
    return
  if (!state.world.month) yearSeason = opts.season === state.world.scene.season ? null : opts.season
  cycle = false
  localTime = false
  choose(state.profile, '', month)
}
function clear(yes, gallery = false) {
  root.classList.toggle('gallery', yes && gallery)
  root.classList.toggle('clear', yes)
  settingsIntoURL()
  if (yes) by('toast').hidden = true
  by('restore').hidden = !yes
  if (root.classList.contains('reviewing') && !viewer.active) redraw({ instant: true })
  if (yes) {
    closeClock()
    flag.hidden = true
  }
}
function choose(profile, message = '', month = state.world.month) {
  if (
    dialog.open &&
    (['story', 'snippet', 'export', 'complete', 'recapShare', 'album'].includes(dialog.dataset.view) ||
      profile.source === 'import')
  )
    menu.hide()
  const entering = !state.profile
  if (entering) {
    root.classList.remove('entry')
    root.classList.toggle('reviewing', !wantsPainting)
    by('startForm').removeAttribute('aria-busy')
    by('username').value = ''
    by('home').title = t('home')
    by('home').setAttribute('aria-label', t('home'))
    window.scrollTo(0, 0)
  }
  const switchingMonth = profile === state.profile && month !== state.world.month
  lockData(true)
  state.profile = profile
  if (month > +profile.through.slice(5, 7)) {
    month = 0
    message = t('FUTURE_MONTH')
  }
  const previous = state.world
  state.world = createWorld(profile, month)
  const defaults = state.world.scene
  if (entering) {
    if (qSeason < 0) opts.season = defaults.season
  } else if (switchingMonth) {
    opts.season = month ? defaults.season : (yearSeason ?? defaults.season)
  } else if (opts.season === previous.scene.season || previous.month !== month) {
    opts.season = defaults.season
  }
  if (
    !switchingMonth &&
    !entering &&
    (previous.login !== profile.login || previous.year !== profile.year)
  )
    yearSeason = null
  if (!pinnedHour && !localTime && !cycle) opts.hour = lastPaperHour = defaults.hour
  state.selection = Math.max(state.world.maxIndex, 0)
  flag.hidden = true
  queuedNotice =
    message || (!root.classList.contains('reviewing') && state.world.empty ? t('empty') : '')
  by('peakTag').hidden = true
  sync(true)
  if (!initial && !switchingMonth) status(t('drawing'))
  redraw({ instant: entering || switchingMonth })
}
function lockData(busy) {
  for (const name of [
    'summary',
    'share',
    'fly',
    'reportShare',
    'downloadAlbum',
    'openCalendar',
    'openPainting',
    'readReview',
  ])
    by(name).disabled = busy
  for (const button of document.querySelectorAll('[data-do=story],[data-do=saveData],[data-do=takeoff]'))
    button.disabled = busy
}
function clearEntryUser() {
  const url = new URL(location.href)
  if (!url.searchParams.has('user')) return
  url.searchParams.delete('user')
  try {
    history.replaceState(null, '', url)
  } catch {}
}
function cancelRequest() {
  activeRequest++
  request?.abort()
  request = null
  if (!state.profile) {
    entry.setStatus(false)
    clearEntryUser()
  }
  by('search').removeAttribute('aria-busy')
  lockData(false)
  status()
}
function reset() {
  cancelRequest()
  if (!state.profile) {
    entry.focus()
    return
  }
  const url = new URL(location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('lang', language())
  location.replace(url)
}
async function lookup(login, year, force = false, month = state.world.month) {
  const id = ++activeRequest
  request?.abort()
  const ctrl = (request = new AbortController())
  if (!state.profile) entry.setStatus(true)
  else {
    status(t('load'))
    by('search').setAttribute('aria-busy', 'true')
  }
  lockData(true)
  try {
    const p = await loadProfile(login, year, { signal: ctrl.signal, refresh: force })
    if (id !== activeRequest) return
    choose(p, p.stale ? t('stale') : periodNotice ? t(periodNotice) : '', month)
    periodNotice = ''
  } catch (e) {
    if (id !== activeRequest || e.name === 'AbortError') return
    status()
    const code = e.code || 'NETWORK'
    if (!state.profile) {
      entry.setStatus(false, code)
      clearEntryUser()
    } else toast(t(code), 5500)
  } finally {
    if (id === activeRequest) {
      request = null
      by('search').removeAttribute('aria-busy')
      lockData(studio.world !== state.world)
    }
  }
}
function settingsIntoURL() {
  const url = new URL(location.href)
  url.search = ''
  if (!state.profile) return
  if (state.profile.source !== 'import') {
    url.searchParams.set('user', state.profile.login)
    url.searchParams.set('year', state.profile.year)
  }
  if (state.world.month) url.searchParams.set('month', String(state.world.month))
  if (!root.classList.contains('reviewing')) url.searchParams.set('view', 'painting')
  if (root.classList.contains('gallery')) {
    url.searchParams.set('view', 'scroll')
    if (viewer.active) url.searchParams.set('fly', String(viewer.focus + 1))
  }
  if (opts.style === 'mineral') url.searchParams.set('style', 'mineral')
  if (opts.season !== state.world.scene.season) url.searchParams.set('season', seasons[opts.season])
  if (Math.abs(opts.hour - state.world.scene.hour) > 0.045)
    url.searchParams.set('hour', opts.hour.toFixed(1))
  if (query.has('lang') || pref('locale')) url.searchParams.set('lang', language())
  try {
    history.replaceState(null, '', url)
  } catch {
    /* Local files may not permit URL changes. */
  }
}
function sync(updateSearch = false) {
  const w = state.world
  root.dataset.style = opts.style
  if (!state.profile) {
    entry.sync()
    syncTime()
    return
  }
  syncReview(w, state.profile, opts.season)
  by('owner').textContent = '@' + w.login
  by('summary').title =
    '@' + w.login + ' · ' + periodLabel(w, language() === 'zh') + ' · ' + t('inspect')
  by('numbers').replaceChildren()
  by('numbers').append(periodLabel(w, language() === 'zh') + '  ·  ' + countLabel(w.total))
  const em = document.createElement('em')
  em.textContent =
    '·  ' +
    (w.empty ? 0 : w.peaks.length) +
    l(' 个活跃周', ' ' + (!w.empty && w.peaks.length === 1 ? 'week' : 'weeks'))
  by('numbers').append(em)
  by('seal').textContent = calendarSeal(w.year)
  if (updateSearch) {
    by('login').value = w.login
    by('year').value = w.year
    by('yr').textContent = w.year
  }
  by('share').title = t('share')
  by('fly').setAttribute('aria-label', t('fly'))
  for (const b of document.querySelectorAll('[data-season]')) {
    b.setAttribute('aria-pressed', String(Number(b.dataset.season) === opts.season))
    b.setAttribute('aria-label', t(seasons[Number(b.dataset.season)]))
  }
  by('sound').setAttribute('aria-pressed', String(!!nature.active))
  document.title =
    'GitInk · ' +
    (root.classList.contains('reviewing')
      ? periodTitle(w, language() === 'zh')
      : l('码上山河', w.month ? 'A month in ink' : 'A year in ink')) +
    ' — @' +
    w.login
  syncTime()
  updatePin()
  settingsIntoURL()
}
function syncTime() {
  const h = opts.hour,
    i = chapter(h)
  by('sunrise').value = h
  by('part').textContent = t(hours[i])
  by('time').setAttribute('aria-label', t('time') + ' · ' + t(hours[i]))
  if (viewer.active && viewer.paused) viewer.step(0)
  if (by('sun').dataset.phase !== hours[i]) {
    by('sun').innerHTML = icon(hours[i])
    by('sun').dataset.phase = hours[i]
  }
  by('hhmm').textContent =
    String(Math.floor(h)).padStart(2, '0') +
    ':' +
    String(Math.floor((h % 1) * 60 + 0.0001)).padStart(2, '0')
  for (const b of document.querySelectorAll('[data-hour]'))
    b.setAttribute('aria-pressed', String(chapter(+b.dataset.hour) === i))
  by('cycle').setAttribute('aria-checked', String(cycle))
  by('localTime').setAttribute('aria-checked', String(localTime))
  root.classList.toggle('night', h >= 18.7 || h < 5.6)
}
function setTime(hour, smooth = false) {
  pinnedHour = true
  cycle = false
  localTime = false
  opts.hour = hour
  lastPaperHour = hour
  syncTime()
  settingsIntoURL()
  redraw({ smooth })
}
function select(index, show = true) {
  const n = state.world.peaks.length
  state.selection = (n + index) % n
  flag.hidden = !show
  updatePin()
}
function updatePin() {
  if (!state.profile) return
  const w = state.world,
    idx = state.selection
  const q = studio.geometry?.peaks[idx]
  if (!q || studio.world !== w || w.empty) {
    by('peakTag').hidden = true
    return
  }
  const tag = by('peakTag')
  const left = q.nx * canvas.clientWidth
  const top = Math.max(q.ny * canvas.clientHeight, by('header').getBoundingClientRect().bottom + 9)
  tag.style.cssText =
    'left:' +
    left +
    'px;top:' +
    top +
    'px;--dx:' +
    clamp(0, 112 - left, canvas.clientWidth - 112 - left) +
    'px'
  tag.hidden = false
  const p = w.peaks[idx]
  by('backward').disabled = by('forward').disabled = w.peaks.length <= 1
  by('peakValue').textContent = countLabel(p.value)
  by('span').textContent = daysLabel(p.from, p.to)
  by('peakPin').title = by('span').textContent + ' · ' + countLabel(p.value)
  by('peakPin').setAttribute('aria-label', t('pin') + ' ' + by('peakPin').title)
  by('peakPin').setAttribute('aria-expanded', String(!flag.hidden))
}
function setting(which, yes) {
  if (which === 'mineral') {
    opts.style = yes ? 'mineral' : 'ink'
    sync()
    redraw({ smooth: true })
    return
  }
  if (which === 'motion') {
    pref('motion', yes ? '1' : '0')
    opts.reducedMotion = yes
    if (yes) cycle = false
  } else {
    opts.quality = yes ? 'low' : 'high'
    pref('quality', opts.quality)
  }
  syncTime()
  redraw({ instant: true })
}
async function audio() {
  try {
    const active = await nature.toggle()
    by('sound').innerHTML = icon(active ? 'sound' : 'muted')
    by('sound').setAttribute('aria-pressed', String(active))
  } catch {
    toast(t('soundError'))
  }
}
function closeClock() {
  by('clock').hidden = true
  by('time').setAttribute('aria-expanded', 'false')
}
function bind() {
  by('year').innerHTML = menu.dateOptions(cover.year)
  by('year').onchange = () => (by('yr').textContent = by('year').value)
  by('search').onsubmit = (e) => {
    e.preventDefault()
    lookup(by('login').value, +by('year').value)
    by('login').blur()
  }
  by('login').onfocus = (e) => e.target.select()
  by('searchOpen').onclick = menu.editor
  by('more').onclick = menu.options
  by('home').onclick = reset
  by('summary').onclick = menu.story
  by('share').onclick = menu.exportsPanel
  by('sound').onclick = audio
  by('locale').onclick = () => {
    setLanguage(language() === 'zh' ? 'en' : 'zh')
    pref('locale', language())
    sync()
  }
  by('restore').onclick = () => clear(false)
  let contact = null
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (root.classList.contains('gallery')) contact = { id: e.pointerId, x: e.clientX, y: e.clientY }
    },
    true,
  )
  root.addEventListener(
    'pointerup',
    (e) => {
      if (contact?.id !== e.pointerId) return
      if (
        root.classList.contains('gallery') &&
        Math.hypot(e.clientX - contact.x, e.clientY - contact.y) < 8
      )
        clear(false)
      contact = null
    },
    true,
  )
  by('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await root.requestFullscreen({ navigationUI: 'hide' })
    } catch {
      clear(true)
    }
  }
  document.addEventListener(
    'fullscreenchange',
    () => (by('full').innerHTML = icon(document.fullscreenElement ? 'exit' : 'fullscreen')),
  )
  by('fly').onclick = () => {
    closeClock()
    viewer.launch(state.world, flag.hidden ? 0 : state.selection)
  }
  by('fhelp').onclick = menu.controls
  document.querySelectorAll('[data-season]').forEach(
    (b) =>
      (b.onclick = () => {
        if (opts.season === +b.dataset.season) return
        localTime = false
        opts.season = +b.dataset.season
        sync()
        redraw()
      }),
  )
  by('time').onclick = () => {
    by('toast').hidden = true
    const clock = by('clock')
    clock.hidden = !clock.hidden
    by('time').setAttribute('aria-expanded', String(!clock.hidden))
  }
  by('sunrise').oninput = (e) => setTime(+e.target.value)
  by('localTime').onclick = () => {
    pinnedHour = false
    localTime = !localTime
    cycle = false
    lastSync = -1
    syncTime()
  }
  by('cycle').onclick = () => {
    localTime = false
    pinnedHour = false
    cycle = !cycle
    if (cycle && opts.reducedMotion) setting('motion', false)
    syncTime()
    settingsIntoURL()
  }
  document.querySelectorAll('[data-hour]').forEach((b) => (b.onclick = () => setTime(+b.dataset.hour)))
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#time,#clock')) closeClock()
    if (!e.target.closest('#peakTag,#fly,#painting,#dialog') && !flag.hidden)
      select(state.selection, false)
  })
  by('file').onchange = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 4194304) return state.profile ? toast(t('badFile')) : entry.setStatus(false, 'badFile')
    try {
      const p = parseProfile(await f.text())
      cancelRequest()
      choose(p, t('onlyLocal'), state.profile ? state.world.month : initialMonth)
    } catch {
      if (!state.profile) entry.setStatus(false, 'INVALID_DATA')
      else toast(t('INVALID_DATA'))
    }
  }
  by('peakPin').onclick = () => select(state.selection, flag.hidden)
  by('backward').onclick = () => select(state.selection - 1)
  by('forward').onclick = () => select(state.selection + 1)
  canvas.addEventListener('pointerdown', (e) => {
    if (!studio.geometry || viewer.active) return
    const x = e.clientX / canvas.clientWidth,
      y = e.clientY / canvas.clientHeight
    if (!opts.reducedMotion) {
      canvas.setPointerCapture(e.pointerId)
      studio.ink.start(x, y)
      if (y > studio.geometry.lake / studio.geometry.H) studio.ripple(x, y)
    }
    if (root.classList.contains('clear') || root.classList.contains('reviewing')) return
    const { peaks } = studio.geometry
    let nearest = 0,
      dist = Infinity
    for (let i = 0; i < peaks.length; i++) {
      let v = peaks[i],
        d = Math.hypot(
          (x - v.nx) * canvas.clientWidth,
          Math.max(0, v.ny - y) * canvas.clientHeight,
          (y - v.ny) * 45,
        )
      if (d < dist) {
        nearest = i
        dist = d
      }
    }
    if (y < 0.69 && dist < Math.max(51, canvas.clientWidth * 0.065)) select(nearest)
    else select(state.selection, false)
  })
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      () => (studio.ink.history = null)
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons && !opts.reducedMotion) {
      studio.ink.move(e.clientX / canvas.clientWidth, e.clientY / canvas.clientHeight)
      return
    }
    if (
      e.pointerType !== 'mouse' ||
      !studio.geometry ||
      root.classList.contains('reviewing') ||
      !flag.hidden ||
      performance.now() - lastPointer < 120 ||
      root.classList.contains('clear')
    )
      return
    lastPointer = performance.now()
    const i = studio.geometry.peaks.findIndex(
      (v) =>
        Math.hypot(e.clientX - v.nx * canvas.clientWidth, e.clientY - v.ny * canvas.clientHeight) < 38,
    )
    if (i >= 0) select(i, false)
  })
  window.addEventListener('keydown', (e) => {
    if (dialog.open || e.altKey || e.metaKey || e.ctrlKey) return
    if (!state.profile) {
      if (e.key === 'Escape' && request) {
        cancelRequest()
        entry.focus()
      } else if (e.key === '/' && !e.target.matches('input,select')) {
        e.preventDefault()
        entry.focus()
      }
      return
    }
    if (e.key === 'Escape' && !by('clock').hidden) {
      closeClock()
      return
    }
    if (e.target.matches('input,select,textarea') && e.key !== 'Escape') return
    if (e.code === 'KeyH') {
      clear(!root.classList.contains('clear'))
      return
    }
    if (e.key === 'Escape' && root.classList.contains('clear')) {
      clear(false)
      return
    }
    if (viewer.active || viewer.loading) {
      viewer.key(e)
      return
    }
    if (e.key === 'Escape') {
      if (request) {
        cancelRequest()
        sync(true)
        if (!studio.image) redraw()
      }
      select(state.selection, false)
      e.target.blur?.()
      return
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const shift = e.key === 'ArrowRight' ? 1 : -1
      if (root.classList.contains('reviewing'))
        selectMonth(clamp(state.world.month + shift, 0, state.world.lastMonth))
      else select(state.selection + shift)
    }
    if (e.key === '/') {
      e.preventDefault()
      if (by('search').offsetWidth) by('login').focus()
      else menu.editor()
    }
  })
  new ResizeObserver(() => {
    if (viewer.active) {
      viewer.resize()
      if (viewer.paused) viewer.step(0)
      return
    }
    clearTimeout(resizing)
    resizing = setTimeout(() => {
      if (studio.image) redraw({ instant: true })
    }, 150)
  }).observe(root)
}
let last = 0,
  lastPaint = 0,
  lastFlight = 0
function loop(now) {
  requestAnimationFrame(loop)
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
  last = now
  if (document.hidden || dialog.open) return
  if (localTime && (lastSync < 0 || now - lastSync > 60000)) {
    const d = new Date()
    lastSync = now
    opts.hour = d.getHours() + d.getMinutes() / 60
    opts.season = seasonOf(d)
    sync()
    redraw({ smooth: true })
  }
  if (cycle && (!viewer.active || !viewer.paused)) {
    opts.hour += dt * 0.25
    if (opts.hour >= 24) {
      opts.hour -= 24
      opts.season = (opts.season + 1) % 4
      sync()
    }
    if (Math.abs(opts.hour - lastPaperHour) > 0.38) {
      lastPaperHour = opts.hour
      redraw({ smooth: true })
    }
    if (now - saveTime > 180) {
      syncTime()
      saveTime = now
    }
  }
  if (viewer.active) {
    const elapsed = now - lastFlight
    const budget = opts.quality === 'low' ? 1000 / 40 : 1000 / 90
    if (!viewer.paused && elapsed >= budget - 1) {
      const speed = viewer.step(Math.min(0.1, elapsed / 1000))
      nature.update(viewer.elapsed, opts.season, speed)
      lastFlight = now - (elapsed % budget) * 0.28
    }
    if (viewer.paused) lastFlight = now
    lastPaint = now
  } else if (now - lastPaint >= (opts.quality === 'low' ? 39 : 30)) {
    studio.render(Math.min(0.15, (now - lastPaint) / 1000))
    lastPaint = now
    nature.update(studio.elapsed, opts.season, 0)
  }
}
icons()
const prefer =
  query.get('lang') || pref('locale') || (navigator.language?.startsWith('zh') ? 'zh' : 'en')
setLanguage(prefer)
bind()
const loadUser = query.get('user')
if (initialMonth && qSeason < 0) opts.season = seasonForMonth(initialMonth)
sync()
redraw({ instant: true })
if (loadUser) lookup(loadUser, query.get('year') ?? cover.year, false, initialMonth)
requestAnimationFrame(loop)
