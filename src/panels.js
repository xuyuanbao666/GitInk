import { t, l, fmt, by, language, daysLabel, countLabel, escapeText as safe } from './i18n.js'
import { periodLabel, periodTitle, summaryLine, metrics, dayLabel } from './period.js'
import { icon } from './icons.js'
import { sceneTitle, viewMonth } from './scene.js'
import { artwork, codebase, save, shareURL, snippets, recapPng, albumJpeg } from './output.js'
const dialog = by('dialog'),
  inside = by('inside')
export function panels(app) {
  let task = null
  let objectURL
  function clearPreview() {
    const preview = by('saved-preview')
    if (preview instanceof HTMLVideoElement) preview.pause()
    if (objectURL) {
      URL.revokeObjectURL(objectURL)
      objectURL = null
    }
  }
  const dateOptions = (year) =>
    Array.from({ length: new Date().getUTCFullYear() - 2007 }, (_, j) => new Date().getUTCFullYear() - j)
      .map((y) => '<option' + (year === y ? ' selected' : '') + '>' + y + '</option>')
      .join('')
  const row = (key, glyph, sub = '', txt = t(key)) =>
    `<button class="row" data-do="${key}">${icon(glyph)}<span>${txt}${sub ? '<small>' + sub + '</small>' : ''}</span>${icon('right')}</button>`
  const toggle = (key, checked) =>
    `<button class="setting" role="switch" data-do="${key}" aria-checked="${checked}"><span>${t(key)}<small>${t(key + 'Text')}</small></span><i></i></button>`
  const button = (key, glyph, label, secondary = false) =>
    `<button class="btn ${secondary ? 'secondary' : ''}" data-do="${key}">${icon(glyph)}${label ?? t(key)}</button>`
  const hide = () => {
    task?.abort()
    task = null
    dialog.close()
  }
  dialog.addEventListener('close', () => {
    if (!dialog.open) {
      clearPreview()
      task?.abort()
      task = null
    }
  })
  by('dismiss').onclick = hide
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) hide()
    }
  })
  function pane(view, title, html) {
    clearPreview()
    task?.abort()
    task = null
    by('clock').hidden = true
    by('time').setAttribute('aria-expanded', 'false')
    app.viewer.release()
    dialog.dataset.view = view
    by('heading').textContent = title
    inside.innerHTML = html
    dialog.scrollTop = 0
    if (!dialog.open) dialog.showModal()
    by('dismiss').focus({ preventScroll: true })
  }
  function editor() {
    pane(
      'editor',
      onReview() ? l('GitHub 账号与年份', 'GitHub account and year') : t('reenter'),
      `<form id="editor">
      <input type="text" maxlength="80" value="${safe(by('login').value)}" autocapitalize="none" spellcheck="false" aria-label="GitHub username" placeholder="GitHub" required>
      <select aria-label="${t('year')}">${dateOptions(+by('year').value)}</select>
      <button class="btn" type="submit">${onReview() ? l('查看', 'View') : t('paint')}</button>
    </form><p>${t('privacy')}</p>${row('import', 'file', t('importTip'))}${row('reset', 'peak')}`,
    )
    const form = by('editor')
    form.elements[0].focus()
    form.elements[0].select()
    form.onsubmit = (e) => {
      e.preventDefault()
      hide()
      app.query(form.elements[0].value, +form.elements[1].value)
    }
  }
  const onReview = () => by('app').classList.contains('reviewing')
  function options() {
    if (onReview()) {
      pane(
        'options',
        t('options'),
        row('takeoff', 'sword', '', t('fly')) +
          row('mount', 'peak', '', l('赏画', 'View the handscroll')) +
          row('import', 'file') +
          (by('locale').offsetWidth ? '' : row('switchLanguage', 'refresh', '', l('English', '中文'))) +
          row('guide', 'help') +
          '<details><summary>' +
          l('画面设置', 'Display settings') +
          '</summary>' +
          toggle('motion', app.settings.reducedMotion) +
          toggle('economy', app.settings.quality === 'low') +
          toggle('mineral', app.settings.style === 'mineral') +
          '</details>' +
          `<a class="row" target="_blank" rel="noreferrer" href="${codebase}">${icon('github')}<span>GitInk · GitHub</span>${icon('upRight')}</a>`,
      )
      by('inside').querySelector('[data-do=takeoff]').disabled = app.busy
      return
    }
    pane(
      'options',
      t('options'),
      row(
        'story',
        'calendar',
        '@' + safe(app.profile.login) + ' · ' + periodLabel(app.world, language() === 'zh'),
      ) +
        (by('locale').offsetWidth ? '' : row('switchLanguage', 'refresh', '', l('English', '中文'))) +
        row('reenter', 'search') +
        row('guide', 'help') +
        (import.meta.env.GITINK_PORTABLE || location.protocol === 'file:'
          ? ''
          : '<a class="row" href="./film.html?lang=' +
            language() +
            '" target="_blank" rel="noopener">' +
            icon('film') +
            '<span>' +
            l('观看 24 秒短片', 'Watch the 24-second film') +
            '</span>' +
            icon('upRight') +
            '</a>') +
        row(
          'mount',
          'peak',
          l('只留画面和题款，轻点恢复操作栏', 'Keep the inscription. Tap to restore controls.'),
          l('赏画', 'View as a handscroll'),
        ) +
        row('hide', 'hide') +
        toggle('mineral', app.settings.style === 'mineral') +
        toggle('motion', app.settings.reducedMotion) +
        toggle('economy', app.settings.quality === 'low') +
        row('import', 'file', t('importTip')) +
        row('saveData', 'download', t('saveTip')) +
        row('reset', 'peak') +
        `<a class="row" target="_blank" rel="noreferrer" href="${codebase}">${icon('github')}<span>GitInk · GitHub</span>${icon('upRight')}</a>`,
    )
    if (app.busy)
      for (const item of inside.querySelectorAll('[data-do=story],[data-do=saveData],[data-do=takeoff]'))
        item.disabled = true
  }
  function dataInfo() {
    pane(
      'dataInfo',
      t('dataInfo'),
      '<p>' +
        t('privacy') +
        '</p><p>' +
        l(
          '只会复用你查询过的同一账号、同一年的日历。生成的公开链接包含用户名和年份。',
          'Only a matching account and year can be reused from local storage. A shared link contains the username and year.',
        ) +
        '</p><p>' +
        t('onlyLocal') +
        '</p>',
    )
  }
  function guide() {
    pane(
      'guide',
      t('guide'),
      `<p>${l('点用户名切换账号和年份，点月份看月报，点数字查看日历。打开画卷可选峰、换季和御剑。', 'Choose a username and year. Pick a month, or select the totals to see the calendar. Open the painting to explore a peak, change seasons or fly.')}</p>
      <h3>${l('读画', 'Reading the painting')} · ${sceneTitle(viewMonth(app.world, app.settings.season), language() === 'zh')}</h3>
      <p>${l('年报取贡献最多的月份为景，并列时取最早的一个月。月报各有花木和天色。空白月份也有风景，不标贡献峰。', 'The year takes its scenery from the busiest month, using the earliest in a tie. Each month has its own plants and light. A quiet month still has scenery, without contribution markers.')}</p>
      <p>${l('从左到右，每个活跃周是一座主峰。周贡献越多，峰的基础高度越高。贡献集中在哪几天，会改变峰的位置和宽度。连续活跃可引出瀑布，较长的间隔留作云水。用户名也参与构图。', 'Each active week raises one peak, from left to right. Weekly totals set the base height. Daily counts shape the spacing and width. Long streaks can feed waterfalls. Breaks leave room for mist and water. Your username also influences the composition.')}</p>
      <p>${l('公开仓库可添村舍，已知的星标和公开发布为夜空添星、点灯。为留出画面空间，房舍、星光和灯火有数量上限。仓库资料以查询时为准，历史年份仅切换贡献日历。', 'Public repositories can add villages, stars appear in the night sky, and known releases light lanterns. Counts have visual caps. Repository metadata is current at lookup time, even for historical calendars.')}</p>
      <p>${l('用手指或鼠标在绢面上拖出墨迹。点击时辰可跟随本地季节，也能开启四季轮转。沿着同一份日历御剑游历横向水墨长卷。按 H 隐藏界面，再按一次恢复。', 'Drag to trail ink on the paper. Follow your local time or watch the seasons turn. Fly across a handscroll of your active weeks. H hides or shows controls.')}</p>
      <h3>${l('数据与隐私', 'Data and privacy')}</h3>
      <p>${t('privacy')} ${t('onlyLocal')}</p>
      <p>${l('本地缓存最多 16 份日历，1 小时内复用。公开日历仅反映 GitHub 对外展示的贡献，平台可能计入匿名私有贡献。', 'The 16 most recent calendars can be reused for an hour. Public GitHub counts can include anonymized private contributions.')} <a target="_blank" rel="noreferrer" href="${codebase}/blob/main/docs/data.md">${l('数据说明', 'Details')} ↗</a></p>
      <div class="buttons">${button('reenter', 'edit')}${button('options', 'menu', t('options'), true)}</div>`,
    )
  }
  function controls() {
    pane(
      'flight',
      t('control'),
      `<p>${l('飞剑默认沿河道自动巡航，每一段旅程对应一周。拖动屏幕或使用方向键进入手动飞行，松手后仍向前滑行。', 'Cruise follows the river through each week. Drag or use the arrow keys to take control. The sword keeps gliding when you let go.')}</p>
    ${[
      ['W S / ↑ ↓', l('升高、降低', 'Ascend / descend')],
      ['A D / ← →', l('向左、向右', 'Fly left / right')],
      ['Shift', t('boost')],
      ['R', t('switchMode')],
      ['[  ]', l('切换山峰', 'Jump between peaks')],
      ['Space', t('pause')],
      ['C', t('photo')],
      ['H', t('hide')],
      ['Esc', t('land')],
    ]
      .map(([k, v]) => '<div class="keyrow"><kbd>' + k + '</kbd><span>' + v + '</span></div>')
      .join('')}
    <p>${l('手机可拖动左侧摇杆，按住右侧双箭头加速。轻触上方箭头寻峰。', 'On touchscreens, drag the left stick and hold the double arrow to accelerate. Use the top arrows to visit peaks.')}</p>
    <div class="buttons">${button('hide', 'hide')}${button('sound', app.nature.active ? 'sound' : 'muted', t('atmosphere'), true)}</div>`,
    )
  }
  function story() {
    const w = app.world,
      p = app.profile,
      zh = language() === 'zh'
    const origin = p.source === 'import' ? t('local') : safe(p.source)
    const first = (new Date(w.from).getUTCDay() + 6) % 7
    const peak = w.busiest
    const highlight = peak
      ? l('单日最高', 'Peak day') + ' · ' + dayLabel(peak.date, zh) + ' · ' + countLabel(peak.count)
      : summaryLine(w, zh)
    const weekdays = l('一二三四五六日'.split(''), 'Mo Tu We Th Fr Sa Su'.split(' '))
    const daily = w.days
      .map((d) => {
        const level = d.count ? Math.sqrt(d.count / peak.count) : 0
        const tip = d.date + ' · ' + countLabel(d.count)
        const tone = level === 1 ? 'record' : level ? 'active' : ''
        if (w.month)
          return `<button type="button" data-day="${tip}" aria-label="${tip}" aria-pressed="false" class="${tone}">${Number(d.date.slice(-2))}</button>`
        return `<span data-day="${tip}" title="${tip}" class="${tone}" style="opacity:${level ? 0.23 + 0.77 * level : 1}"></span>`
      })
      .join('')
    const weekOptions = w.peaks
      .map(
        (p, i) =>
          `<option value="${i}" ${app.selection === i ? 'selected' : ''}>${daysLabel(p.from, p.to)} · ${countLabel(p.value)}${i === w.maxIndex ? ' · ' + t('focus') : ''}</option>`,
      )
      .join('')
    const stats = metrics(w, zh)
      .map(([n, s]) => '<span><b>' + n + '</b>' + s + '</span>')
      .join('')
    const run =
      w.longest > 1
        ? l('最长连续', 'Longest streak') + ' · ' + daysLabel(w.streakStart, w.streakEnd)
        : ''
    const labels = w.month ? weekdays.map((a) => '<small>' + a + '</small>').join('') : ''
    const repositories =
      !w.month && p.repos.length
        ? `<details><summary>${t('repos')} · ${p.repos.length}${p.stars == null ? '' : '　☆ ' + fmt(p.stars)}</summary><div id="repoList">${p.repos.map((r) => '<a href="https://github.com/' + encodeURIComponent(p.login) + '/' + encodeURIComponent(r.name) + '" target="_blank" rel="noreferrer"><span>' + safe(r.name) + '</span><small>☆ ' + fmt(r.stars) + '</small></a>').join('')}</div></details>`
        : ''
    const notes = []
    if (p.stale) notes.push(t('stale'))
    if (p.warnings?.includes('REPOS_UNAVAILABLE'))
      notes.push(l('仓库信息暂不可用，已保留贡献日历。', 'Repository data unavailable. Calendar only.'))
    if (p.warnings?.includes('REPOS_TRUNCATED'))
      notes.push(
        l('只展示最近更新的 100 个仓库。', 'Showing the 100 most recently updated repositories.'),
      )
    if (p.warnings?.includes('RELEASES_PARTIAL'))
      notes.push(l('仅统计部分仓库的公开发布。', 'Release coverage is partial.'))
    const review = onReview()
    pane(
      'story',
      review ? periodLabel(w, zh) + ' · ' + t('story') : '@' + p.login + '  ·  ' + periodLabel(w, zh),
      `
      <div class="metrics">${stats}</div>
      <div id="cal" class="${w.month ? 'monthCalendar' : ''}" role="${w.month ? 'group' : 'img'}" aria-label="${t('story')}">${labels}${'<span class="blank"></span>'.repeat(first) + daily}</div>
      <div id="detailDay" aria-live="polite">${highlight}</div>
      ${run ? '<div class="run">' + run + '</div>' : ''}
      ${!w.month && w.firstActive && w.active > 1 ? '<div class="run">' + l('首次贡献', 'First contribution') + ' · ' + dayLabel(w.firstActive, zh) + '</div>' : ''}
      ${
        w.empty || review
          ? ''
          : `<h3>${t('peaks')} · ${w.peaks.length}</h3>
        <select id="weekSelect" aria-label="${t('peaks')}">${weekOptions}</select>
        <div class="buttons">${button('jump', 'peak', t('seePeak')) + button('takeoff', 'sword', t('flightFrom'), true)}</div>`
      }
      ${repositories}
      <p>${review ? '@' + safe(p.login) + ' · ' : ''}${origin} ${p.cached ? '(' + t('cache') + ')' : ''} · ${t('upto')} ${safe(w.through)}${notes.length ? '<br>' + notes.join(' ') : ''}</p>
      <div class="buttons">${p.source === 'import' ? '' : button('updated', 'refresh')}${button('saveData', 'download', t('saveData'), true)}</div>
    `,
    )
    let pinned = ''
    const showDay = (e) => {
      if (e.type === 'click' && e.target.dataset.day) {
        pinned = pinned === e.target.dataset.day ? '' : e.target.dataset.day
        by('cal')
          .querySelectorAll('button')
          .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.day === pinned)))
      }
      by('detailDay').textContent =
        (e.type === 'click' ? pinned : e.target.dataset.day) || pinned || highlight
    }
    by('cal').onpointerover = by('cal').onfocusin = by('cal').onclick = showDay
    by('cal').onpointerleave = () => (by('detailDay').textContent = pinned || highlight)
  }
  async function exportAlbum() {
    if (app.busy || !app.profile || (dialog.open && dialog.dataset.view === 'album' && task)) return
    const profile = app.profile,
      zh = language() === 'zh',
      style = app.settings.style
    const caption = profile.year + ' · ' + t('album')
    pane(
      'album',
      caption,
      `<div id="albumPreview"><canvas id="albumSheet" aria-hidden="true"></canvas></div>
      <div id="albumStatus" role="status" aria-live="polite">${t('prepare')}</div>
      <div id="albumActions"><progress id="albumProgress" aria-label="${t('paintingAlbum')}" value="0" max="12"></progress>
      <button type="button" class="btn secondary" id="cancelAlbum">${t('cancel')}</button></div>`,
    )
    const control = new AbortController()
    task = control
    const active = () =>
      !control.signal.aborted && task === control && dialog.open && app.profile === profile
    const sheet = by('albumSheet'),
      preview = by('albumPreview'),
      status = by('albumStatus'),
      actions = by('albumActions')
    by('cancelAlbum').onclick = hide
    try {
      const { blob, name } = await albumJpeg(profile, style, zh, sheet, control.signal, (month) => {
        if (!active()) return
        by('albumProgress').value = month
        status.textContent = t('paintingAlbum') + ' · ' + month + ' / 12'
      })
      if (!active()) return
      objectURL = URL.createObjectURL(blob)
      const img = document.createElement('img')
      img.id = 'saved-preview'
      img.src = objectURL
      img.alt = '@' + profile.login + ' · ' + caption
      if (img.decode) await img.decode()
      if (!active()) return
      preview.replaceChildren(img)
      status.textContent = t('albumReady')
      const download = document.createElement('a')
      download.className = 'btn'
      download.id = 'saveAlbum'
      download.href = objectURL
      download.download = name
      download.innerHTML = icon('download') + t('again')
      actions.replaceChildren(download)
      download.click()
    } catch (error) {
      if (!active()) return
      preview.hidden = true
      status.textContent = t('fail')
      actions.innerHTML =
        '<button class="btn" data-do="album">' + icon('refresh') + t('albumRetry') + '</button>'
      console.warn('Twelve-month image export failed', error)
    } finally {
      sheet.width = sheet.height = 1
      if (task === control) task = null
    }
  }

  async function exportReport() {
    if (app.busy) return
    const w = app.world,
      profile = app.profile,
      zh = language() === 'zh'
    const options = { ...app.settings }
    pane(
      'recapShare',
      periodTitle(w, zh),
      '<div id="recapReady" role="status">' +
        t('prepare') +
        '</div><div class="buttons" id="summaryButtons"><button class="btn" id="saveReview" disabled>' +
        icon('download') +
        l('保存图片', 'Save image') +
        '</button>' +
        (profile.source === 'import'
          ? ''
          : '<button class="btn secondary" id="linkReview">' +
            icon('link') +
            l('复制链接', 'Copy link') +
            '</button>') +
        '</div><div id="copyState" role="status"></div>' +
        row('album', 'download', '2668 × 2178 · JPG'),
    )
    const control = new AbortController()
    task = control
    if (by('linkReview'))
      by('linkReview').onclick = async () => {
        const link = shareURL(w, options)
        try {
          await navigator.clipboard.writeText(link)
          if (!control.signal.aborted && by('copyState')) by('copyState').textContent = t('copied')
        } catch {
          if (control.signal.aborted || !by('summaryButtons')) return
          let input = by('reviewUrl')
          if (!input) {
            input = document.createElement('input')
            input.readOnly = true
            input.id = 'reviewUrl'
            input.setAttribute('aria-label', l('总结链接', 'Recap link'))
            by('summaryButtons').after(input)
          }
          input.value = link
          input.focus()
          input.select()
        }
      }
    try {
      const { blob, name } = await recapPng(w, options, zh, control.signal)
      if (control.signal.aborted) return
      objectURL = URL.createObjectURL(blob)
      const img = document.createElement('img')
      img.src = objectURL
      img.id = 'saved-preview'
      img.alt = periodTitle(w, zh) + ' · ' + countLabel(w.total)
      by('recapReady').replaceChildren(img)
      const download = by('saveReview')
      download.disabled = false
      download.onclick = () => save(blob, name)
    } catch {
      if (!control.signal.aborted && by('recapReady')) by('recapReady').textContent = t('fail')
    }
  }
  function exportsPanel() {
    const local = app.profile.source === 'import'
    pane(
      'export',
      t('export'),
      `<canvas id="preview" width="820" height="365"></canvas>
    ${local ? '<p>' + t('onlyLocal') + '</p>' : '<div class="buttons">' + button('copyLink', 'link') + button('linkFly', 'sword', l('御剑链接', 'Flight link'), true) + button('readme', 'github', l('个人主页', 'Profile README'), true) + '</div>'}
    <section id="choices">
      ${row('album', 'download', '2668 × 2178 · JPG') + row('wall', 'screen', '3840 × 2160 · PNG') + row('poster', 'mobile', '1440 × 2560 · PNG' + (local ? '' : l(' · 含御剑链接二维码', ' · with flight QR'))) + row('card', 'code', '1600 × 640 · SVG') + row('film', 'film', app.world.month ? l('约 16 秒', '16 seconds') : t('clip'), app.world.month ? l('月度短片', 'Month in motion') : t('film')) + (local ? row('readme', 'github', t('readmeSub')) : '')}
    </section>
    <div id="rendering" role="status" hidden><progress id="progress" max="1"></progress><span id="progressLabel"></span></div>`,
    )
    const c = by('preview'),
      painting = by('painting')
    c.width = 840
    c.height = Math.round((840 * painting.height) / painting.width)
    const ctx = c.getContext('2d')
    ctx.drawImage(painting, 0, 0, c.width, c.height)
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text)
      if (by('copyState')) by('copyState').textContent = t('copied')
    } catch {
      const area = by('snippet')
      if (!area) return
      area.focus()
      area.select()
      try {
        if (document.execCommand('copy')) {
          if (by('copyState')) by('copyState').textContent = t('copied')
          return
        }
      } catch {}
      by('copyState').textContent = t('copyFail')
    }
  }
  function showSnippet(which) {
    const local = app.profile.source === 'import',
      link = which === 'link' || which === 'linkFly'
    const text = link
      ? shareURL(app.world, { ...app.settings, painting: true }, which === 'linkFly')
      : snippets(app.world, app.settings, local)[which]
    pane(
      'snippet',
      link ? (which === 'linkFly' ? l('复制御剑链接', 'Copy flight link') : t('copyLink')) : t('readme'),
      `<p>${
        link
          ? l(
              '链接包含用户名、统计时段和画面设置。对方打开时会重新读取公开数据，画面可能随贡献变化。',
              'The link includes the user, date range and artwork settings. Its data can change on the next visit.',
            )
          : which === 'md'
            ? l(
                '下载 gitink.svg，放到个人主页仓库根目录，再把下方代码贴进 README.md。',
                'Download gitink.svg into your profile repository root and add this to README.md.',
              )
            : l(
                '将以下内容保存为个人主页仓库的 .github/workflows/gitink.yml。工作流需要写入图片的权限，每日刷新所选年份。',
                'Save as .github/workflows/gitink.yml in your profile repository. The workflow needs write access to refresh the selected year daily.',
              )
      }</p>
      <textarea readonly rows="${which === 'yaml' ? 9 : 4}" id="snippet" aria-label="${which}"></textarea>
      <div id="copyState" role="status"></div>
      <div class="buttons">${button('copy', 'copy') + button('export', 'back', t('back'), true)}</div>
      ${which === 'md' ? row('card', 'download', 'gitink.svg') + (local ? '' : row('yaml', 'refresh', 'GitHub Actions', l('自动更新', 'Set up updates'))) : ''}
      ${which === 'yaml' ? row('readme', 'code', 'README.md') : ''}
      <div id="rendering" role="status" hidden><progress id="progress" max="1"></progress><span id="progressLabel"></span></div>`,
    )
    by('snippet').value = text
    if (link) copy(text)
  }
  async function render(format) {
    if (task) return
    const control = new AbortController()
    task = control
    const label = by('progressLabel'),
      bar = by('progress'),
      status = by('rendering')
    const buttons = [...inside.querySelectorAll('button')]
    buttons.forEach((b) => (b.disabled = true))
    status.hidden = false
    status.scrollIntoView({ block: 'nearest' })
    try {
      const { blob, name } = await artwork(
        app.world,
        { ...app.settings, imported: app.profile.source === 'import' },
        format,
        control.signal,
        (v) => {
          bar.value = v
          label.textContent =
            (format === 'film' ? t('record') : t('prepare')) + ' ' + Math.round(v * 100) + '%'
        },
      )
      if (control.signal.aborted) return
      save(blob, name)
      pane(
        'complete',
        name,
        `<p>${t('done')}</p><div class="buttons"><button id="again" class="btn">${icon('download')}${t('again')}</button>${button('export', 'back', t('back'), true)}</div>${format === 'card' ? row('readme', 'github', t('readmeSub')) : ''}`,
      )
      by('again').onclick = () => save(blob, name)
      const isMovie = format === 'film'
      const preview = document.createElement(isMovie ? 'video' : 'img')
      preview.id = 'saved-preview'
      if (isMovie) {
        preview.controls = true
        preview.playsInline = true
        preview.preload = 'metadata'
      } else preview.alt = t(format) + ' · ' + app.world.login
      objectURL = URL.createObjectURL(blob)
      preview.src = objectURL
      inside.prepend(preview)
      // Only a deliberate tap opens the system share sheet.
      if (navigator.share && navigator.canShare && typeof File === 'function') {
        const files = [new File([blob], name, { type: blob.type.split(';')[0] })]
        if (navigator.canShare({ files })) {
          const send = document.createElement('button')
          send.type = 'button'
          send.className = 'btn secondary'
          send.innerHTML = icon('share') + t('share')
          send.onclick = async () => {
            try {
              await navigator.share({ files, title: 'GitInk' })
            } catch (err) {
              if (err.name !== 'AbortError')
                inside.querySelector('p').textContent = l(
                  '系统分享不可用，请保存后分享。',
                  'Save the file to share it manually.',
                )
            }
          }
          by('again').after(send)
        }
      }
    } catch (err) {
      if (control.signal.aborted) return
      label.textContent = err.message === 'notSupported' ? t('notSupported') : t('fail')
      bar.hidden = true
      console.warn('Export failed', err)
    } finally {
      if (task === control) task = null
      buttons.forEach((b) => (b.disabled = false))
    }
  }
  inside.addEventListener('click', (e) => {
    const node = e.target.closest('[data-do]')
    if (!node || node.disabled) return
    const act = node.dataset.do
    if (['wall', 'poster', 'card', 'film'].includes(act)) return render(act)
    if (act === 'album') return exportAlbum()
    if (act === 'readme') return showSnippet('md')
    if (act === 'yaml') return showSnippet('yaml')
    if (act === 'copyLink') return showSnippet('link')
    if (act === 'linkFly') return showSnippet('linkFly')
    if (act === 'copy') return copy(by('snippet').value)
    if (act === 'export') return exportsPanel()
    if (app.busy && ['story', 'saveData', 'jump', 'takeoff', 'export', 'readme'].includes(act)) return
    if (act === 'story') return story()
    if (act === 'reenter') return editor()
    if (act === 'guide') return guide()
    if (act === 'options') return options()
    if (act === 'saveData')
      return save(
        new Blob([JSON.stringify(app.profile, null, 2)], { type: 'application/json' }),
        'GitInk-' + app.profile.login + '-' + app.profile.year + '.json',
      )
    if (act === 'sound') {
      app.audio()
      hide()
      return
    }
    if (act === 'mineral' || act === 'motion' || act === 'economy') {
      const val = node.getAttribute('aria-checked') !== 'true'
      node.setAttribute('aria-checked', String(val))
      app.setting(act, val)
      return
    }
    const at = Number(by('weekSelect')?.value)
    hide()
    if (act === 'mount') app.clear(true, true)
    if (act === 'hide') app.clear(true)
    if (act === 'switchLanguage') by('locale').click()
    if (act === 'import') by('file').click()
    if (act === 'reset') app.reset()
    if (act === 'updated') app.query(app.profile.login, app.profile.year, true)
    if (act === 'jump') {
      app.showReview(false)
      app.select(at, true)
    }
    if (act === 'takeoff') app.viewer.launch(app.world, Number.isInteger(at) ? at : 0)
  })
  return {
    hide,
    editor,
    options,
    guide,
    dataInfo,
    controls,
    story,
    exportsPanel,
    exportReport,
    exportAlbum,
    dateOptions,
  }
}
