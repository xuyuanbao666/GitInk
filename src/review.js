import { by, t, l, language, countLabel } from './i18n.js'
import { metrics, monthLabel, periodTitle, summaryLine, dayLabel } from './period.js'

import { sceneTitle, viewMonth } from './scene.js'

export function mountReview({ onMonth, openCalendar, edit, openPainting, save, album, view }) {
  const strip = by('periods'),
    tabs = []
  for (let m = 0; m <= 12; m++) {
    const el = document.createElement('button')
    el.dataset.month = String(m)
    el.type = 'button'
    el.onclick = () => onMonth(m)
    strip.append(el)
    tabs.push(el)
  }
  by('pickAccount').onclick = edit
  by('openCalendar').onclick = openCalendar
  by('reportShare').onclick = save
  by('downloadAlbum').onclick = album
  by('openPainting').onclick = openPainting
  by('readReview').onclick = view
  strip.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    const at = tabs.indexOf(e.target)
    const n = tabs.filter((b) => !b.disabled).length
    if (!n) return
    const index =
      e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (n + at + (e.key === 'ArrowRight' ? 1 : -1)) % n
    tabs[index].focus({ preventScroll: true })
    tabs[index].click()
  })
  return function syncReview(w, profile, season) {
    const zh = language() === 'zh'
    const title = periodTitle(w, zh)
    by('journalTitle').textContent = title
    by('reviewLine').textContent = summaryLine(w, zh)
    by('profileName').textContent = '@' + w.login
    const label = l('切换账号或年份', 'Change account or year')
    by('pickAccount').setAttribute('aria-label', w.login + ' · ' + label)
    by('pickAccount').title = label
    by('recap').setAttribute('aria-label', title)
    by('painting').setAttribute(
      'aria-label',
      by('app').classList.contains('reviewing')
        ? title + ' · ' + l('水墨山水', 'Ink landscape') + ' · ' + sceneTitle(viewMonth(w, season), zh)
        : t('points'),
    )
    const caption = []
    if (profile.source === 'import') caption.push(t('local'))
    if (profile.stale) caption.push(t('cache'))
    if (w.partial) caption.push(t('upto') + ' ' + dayLabel(w.through, zh))
    by('cutoff').textContent = caption.join(' · ')
    by('cutoff').hidden = !caption.length
    strip.setAttribute('aria-label', l('按月查看', 'View by month'))
    const mdata = metrics(w, zh)
    for (let i = 0; i < 3; i++) {
      const item = by('metric' + i)
      item.children[0].textContent = mdata[i][0]
      if (!i) item.dataset.digits = String(Math.min(mdata[i][0].length, 8))
      item.children[1].textContent = mdata[i][1]
    }
    by('openCalendar').setAttribute(
      'aria-label',
      mdata.map(([n, k]) => n + ' ' + k).join(' · ') + ' · ' + t('inspect'),
    )
    by('openCalendar').title = t('inspect')
    for (let m = 0; m <= 12; m++) {
      const el = tabs[m]
      const future = m > w.lastMonth
      const n = m ? w.months[m - 1] : w.months.reduce((a, b) => a + b, 0)
      const text = monthLabel(m, zh)
      const detail =
        text +
        ' · ' +
        (future
          ? l('超出统计范围', 'Outside the calendar')
          : countLabel(n) + (m ? ' · ' + sceneTitle(m, zh) : ''))
      el.textContent = text
      el.disabled = future
      el.title = detail
      el.setAttribute('aria-label', detail)
      el.setAttribute('aria-pressed', String(w.month === m))
      el.tabIndex = m === w.month ? 0 : -1
    }
    by('readReview').textContent = l('总结', 'Recap')
    by('openPainting').textContent = l('画卷', 'Painting')
    by('reportShare').setAttribute('aria-label', l('分享总结', 'Share recap'))
    by('reportShare').title = l('分享总结', 'Share recap')
  }
}
