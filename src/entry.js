import { by, t, l } from './i18n.js'
import { calendarSeal } from './world.js'
import { monthLabel } from './period.js'

// Decorative brush positions for the front page. This scene has no calendar or account.
export const cover = {
  cover: true,
  seed: 17498,
  year: new Date().getUTCFullYear(),
  maxIndex: 1,
  peaks: [0.28, 1, 0.42, 0.12, 0.62, 0.35, 0.21].map((height) => ({ height, value: height, streak: 0 })),
  repos: [],
  knownStars: 0,
  knownReleases: 0,
  idleDays: 0,
}

export function mountEntry({ menu, query, month, flight, painting, submit, cancel }) {
  const input = by('username'),
    year = by('entryYear'),
    form = by('startForm')
  const notice = by('entryStatus'),
    button = by('generate'),
    file = by('importCalendar')
  const requestedYear = Number(query.get('year'))
  year.innerHTML = menu.dateOptions(requestedYear)
  input.value = (query.get('user') || '').slice(0, 80)
  let pending = false,
    error = ''
  function sync() {
    const title = month
      ? l('你的 GitHub ' + month + ' 月总结', 'Your GitHub recap for ' + monthLabel(month, false))
      : t('welcome')
    by('welcomeTitle').textContent = title
    const action = flight
      ? l('御剑入画', 'Start flight')
      : painting
        ? l('生成画卷', 'Paint landscape')
        : month
          ? l('生成月度总结', 'Create recap')
          : t('generate')
    document.title = 'GitInk · ' + title
    by('painting').setAttribute('aria-label', l('水墨山水', 'Chinese ink landscape'))
    by('seal').textContent = calendarSeal(+year.value)
    by('dataInfo').title = t('dataInfo')
    input.placeholder = l('输入 GitHub 用户名', 'GitHub username')
    year.setAttribute('aria-label', t('year'))
    button.querySelector('span').textContent = pending ? t('cancel') : action
    by('home').title = t('draw')
    by('home').setAttribute('aria-label', t('draw'))
    notice.textContent = pending ? t('load') : error ? t(error) : ''
    notice.hidden = !notice.textContent
    notice.classList.toggle('problem', !!error)
  }
  function setStatus(busy, code = '') {
    pending = busy
    error = code
    form.setAttribute('aria-busy', String(pending))
    input.readOnly = pending
    year.disabled = file.disabled = pending
    input.setAttribute(
      'aria-invalid',
      String(['emptyLogin', 'INVALID_LOGIN', 'NOT_FOUND'].includes(error)),
    )
    sync()
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    if (pending) {
      cancel()
      input.focus()
      return
    }
    if (!input.value.trim()) {
      setStatus(false, 'emptyLogin')
      input.focus()
      return
    }
    input.blur()
    submit(input.value.trim(), +year.value)
  }
  input.oninput = () => {
    if (error) setStatus(false)
  }
  year.onchange = () => setStatus(false)
  file.onclick = () => by('file').click()
  by('dataInfo').onclick = menu.dataInfo
  function focus() {
    if (!pending) input.focus()
  }
  return { sync, setStatus, focus }
}
