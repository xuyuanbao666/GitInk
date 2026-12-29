export const seasons = ['spring', 'summer', 'autumn', 'winter']
export const hours = ['dawn', 'day', 'dusk', 'night']
export const by = (id) => document.getElementById(id)
const dict = {
  home: ['返回首页', 'Return to start'],
  welcome: ['你的 GitHub 年度总结', 'Your GitHub year in review'],
  username: ['GitHub 用户名', 'GitHub username'],
  generate: ['生成年度总结', 'Create recap'],
  publicOnly: ['仅用公开数据，无需登录', 'Public data, no sign-in'],
  dataInfo: ['数据与隐私', 'Data and privacy'],
  emptyLogin: ['请输入你的 GitHub 用户名。', 'Enter your GitHub username.'],
  draw: ['选择账号与年份', 'Choose account and year'],
  paint: ['生成', 'Paint'],
  sound: ['山间环境声', 'River and wind'],
  full: ['全屏', 'Fullscreen'],
  repo: ['查看 GitHub 源码', 'View source on GitHub'],
  options: ['更多选项', 'More options'],
  prev: ['上一峰', 'Previous peak'],
  next: ['下一峰', 'Next peak'],
  land: ['返回画卷', 'Back to ink'],
  photo: ['拍摄飞行画面', 'Take a flight photo'],
  control: ['飞行指南', 'Flight guide'],
  boost: ['加速', 'Boost'],
  inspect: ['查看贡献足迹', 'Explore contributions'],
  spring: ['春', 'Spring'],
  summer: ['夏', 'Summer'],
  autumn: ['秋', 'Fall'],
  winter: ['冬', 'Winter'],
  fly: ['御剑飞行', 'Sword flight'],
  share: ['分享', 'Share'],
  pause: ['暂停或继续', 'Pause or resume'],
  time: ['时辰', 'Time of day'],
  dawn: ['晨曦', 'Dawn'],
  day: ['晴昼', 'Day'],
  dusk: ['夕照', 'Dusk'],
  night: ['月夜', 'Night'],
  cycle: ['四季与昼夜流转', 'Cycle days and seasons'],
  localTime: ['跟随当地时间与季节', 'Use local time and season'],
  restore: ['显示界面', 'Show controls'],
  close: ['关闭', 'Close'],
  boarding: ['御剑入画…', 'Entering the valley…'],
  pin: ['查看这一周', 'Explore this week'],
  back: ['返回', 'Back'],
  cancel: ['取消', 'Cancel'],
  story: ['贡献日历', 'Contribution calendar'],
  captured: ['已拍摄', 'Photo captured'],
  manual: ['手动飞行', 'Free flight'],
  automatic: ['自动巡航', 'Cruise'],
  landing: ['轻触左右箭头切换山峰', 'Use the arrows to visit other peaks'],
  switchMode: ['切换手动飞行和自动巡航', 'Switch cruise and free flight'],
  intro: [
    '左右调头，上下升降，按住 Shift 加速，Esc 返回',
    '← → Turn · ↑ ↓ Altitude · Shift Boost · Esc Return',
  ],
  touchIntro: ['拖动画面驾驭飞剑，按住双箭头加速', 'Drag to steer · Hold the double arrow to boost'],
  paused: ['飞行已暂停', 'Flight paused'],
  goOn: ['继续飞行', 'Resume flight'],
  unsupported: [
    '无法展开御剑长卷，请尝试开启轻量渲染。画卷和导出仍可使用。',
    'Flight could not start. Try low power mode. Painting and exports remain available.',
  ],
  hide: ['隐去界面', 'Hide controls'],
  mineral: ['青绿设色', 'Mineral colors'],
  mineralText: [
    '默认使用水墨长卷，开启后切换为青绿山水',
    'Add mineral blues and greens to the ink painting',
  ],
  motion: ['减少动态效果', 'Reduce motion'],
  motionText: ['静止画卷，关闭自动昼夜切换', 'Still artwork without automatic day or night transitions'],
  economy: ['轻量渲染', 'Low power mode'],
  economyText: ['降低分辨率与飞行特效负载', 'Reduce resolution and flight effects'],
  atmosphere: ['风声与流水', 'Wind and river'],
  guide: ['画卷指南', 'About the scroll'],
  import: ['导入本地日历', 'Import calendar'],
  importTip: [
    '读取 GitInk JSON 或 GitHub 贡献日历 HTML',
    'Open a GitInk JSON file or a GitHub calendar HTML file',
  ],
  saveData: ['保存全年数据', 'Save year data'],
  saveTip: ['包含已记录的所有月份', 'Includes every recorded month'],
  reset: ['返回首页', 'Return to start'],
  reenter: ['换一个 GitHub 用户', 'Paint a GitHub profile'],
  privacy: [
    '在线查询将向 github-contributions-api.jogruber.de 发送用户名和年份，并向 GitHub 查询公开仓库。也可以直接导入本地数据。',
    'Online lookups send the username and year to github-contributions-api.jogruber.de and request public repositories from GitHub. Local import works offline.',
  ],
  onlyLocal: ['本地文件仅在此设备解析。', 'Imported files stay on this device.'],
  load: ['正在读取公开贡献…', 'Reading the public calendar…'],
  drawing: ['正在铺墨…', 'Painting…'],
  year: ['年份', 'Year'],
  badFile: ['请选择 4 MB 以内的 JSON 或 HTML。', 'Choose a JSON or HTML file under 4 MB.'],
  stale: [
    '暂时无法更新，已使用同一用户和年份的快照。',
    'Unable to update. Showing a saved copy of this calendar.',
  ],
  empty: ['这段时间没有贡献记录。', 'No contributions were recorded in this period.'],
  renderError: ['绘制失败，请打开轻量渲染再试。', 'Rendering failed. Try low power mode.'],
  soundError: ['浏览器无法开启声音。', 'Audio is unavailable.'],
  INVALID_LOGIN: ['请输入有效的 GitHub 用户名', 'Enter a valid GitHub username.'],
  INVALID_MONTH: ['请选择 1 至 12 月。', 'Select a month from 1 to 12.'],
  FUTURE_MONTH: [
    '该月超出统计范围，已显示年度总结。',
    'That month is outside the calendar. Showing the year instead.',
  ],
  INVALID_YEAR: ['请选择有效年份', 'Choose a valid year.'],
  NOT_FOUND: ['找不到这个 GitHub 用户', 'This GitHub user was not found.'],
  NO_DATA: ['没有可用的日历数据', 'Calendar data unavailable.'],
  INVALID_DATA: ['日历数据格式不正确', 'This calendar could not be read.'],
  RATE_LIMIT: [
    '查询过于频繁，请稍后重试或导入本地文件。',
    'Rate limit reached. Try later or import a local calendar.',
  ],
  TIMEOUT: ['查询超时，请稍后重试或导入日历。', 'Request timed out. Try again or import a calendar.'],
  NETWORK: [
    '暂时无法读取日历，请重试或导入本地文件。',
    'Calendar unavailable. Try again or import a local file.',
  ],
  export: ['收藏山河', 'Keep your landscape'],
  wall: ['4K 桌面壁纸', '4K wallpaper'],
  poster: ['手机分享海报', 'Portrait poster'],
  card: ['个人主页动图', 'Animated profile image'],
  readme: ['嵌入 GitHub 个人主页', 'Add to your GitHub profile'],
  readmeSub: [
    '复制 Markdown，或用 GitHub Actions 自动更新',
    'Copy Markdown or update the image with GitHub Actions',
  ],
  copyLink: ['复制画卷链接', 'Copy link'],
  copy: ['复制', 'Copy'],
  copied: ['已复制到剪贴板', 'Copied to clipboard'],
  copyFail: ['请手动复制选中的文本', 'Copy the selected text manually.'],
  save: ['保存', 'Save'],
  film: ['年度山河影片', 'Year in motion'],
  clip: ['四季流转 · 约 16 秒', 'A 16-second journey through the seasons'],
  record: ['正在绘制，保持此页可见…', 'Rendering… Keep this tab visible.'],
  notSupported: [
    '当前浏览器不支持视频导出，请使用新版 Chrome 或 Edge。',
    'Video export requires a browser with MediaRecorder support. Try Chrome or Edge.',
  ],
  fail: ['导出未完成，请重试。', 'Could not complete export. Try again.'],
  prepare: ['正在准备…', 'Preparing…'],
  album: ['十二月景长图', 'All 12 months'],
  albumTip: ['生成并下载十二月景长图', 'Create and download all 12 landscapes'],
  paintingAlbum: ['正在绘制十二月景', 'Painting the twelve landscapes'],
  albumReady: [
    '长图已生成，可再次下载或长按保存。',
    'Ready. Download again or hold the image to save it.',
  ],
  albumRetry: ['重新生成', 'Try again'],
  done: [
    '已生成，若浏览器未自动保存，可再次下载。',
    'Ready. Download again if your browser did not save it.',
  ],
  again: ['再次下载', 'Download again'],
  local: ['本地导入', 'Local import'],
  source: ['数据来源', 'Source'],
  cache: ['缓存', 'Cached'],
  contrib: ['次贡献', 'contributions'],
  active: ['活跃日', 'active days'],
  weeks: ['活跃周', 'active weeks'],
  streak: ['连续天数', 'best streak'],
  peaks: ['寻峰', 'Find a peak'],
  seePeak: ['在画中查看', 'Find in painting'],
  flightFrom: ['从此起飞', 'Fly from here'],
  updated: ['更新', 'Refresh'],
  repos: ['公开仓库', 'Public repositories'],
  unknown: ['未知', 'unavailable'],
  upto: ['截至', 'Through'],
  peak: ['峰', 'Peak'],
  focus: ['最高峰', 'Busiest week'],
  points: ['点击山峰查看每周记录', 'Select a peak to explore that week'],
}
let english = false
export function language() {
  return english ? 'en' : 'zh'
}
export function setLanguage(lang) {
  english = lang === 'en'
  document.documentElement.lang = english ? 'en' : 'zh-CN'
  by('locale').textContent = english ? '中' : 'EN'
  by('locale').title = english ? '中文' : 'English'
  by('locale').setAttribute('aria-label', by('locale').title)
  by('year').setAttribute('aria-label', t('year'))
  by('sunrise').setAttribute('aria-label', t('time'))
  by('login').setAttribute('aria-label', l('GitHub 用户名', 'GitHub username'))
  by('share').setAttribute('aria-label', t('share'))
  by('auto').title = t('switchMode')
  by('painting').setAttribute('aria-label', t('points'))
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t)
  for (const el of document.querySelectorAll('[data-tip]')) {
    el.title = t(el.dataset.tip)
    el.setAttribute('aria-label', el.title)
  }
}
export const l = (zh, en) => (english ? en : zh)
export const t = (k) => dict[k]?.[+english] || k
export const fmt = (n) => Number(n).toLocaleString(english ? 'en-US' : 'zh-CN')
export const daysLabel = (from, to) =>
  [from, to]
    .map((x, i) => (x === from && i === 1 ? '' : x.slice(5).replace('-', '/')))
    .filter(Boolean)
    .join(' – ')
export const countLabel = (n) => fmt(n) + l(' 次贡献', n === 1 ? ' contribution' : ' contributions')
export const escapeText = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
