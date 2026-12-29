// Period arithmetic is UTC, like the public calendar. Zero selects its whole year.
export function monthNumber(raw) {
  if (raw == null || raw === '' || raw === 0) return 0
  if (!['number', 'string'].includes(typeof raw) || !/^(0?[1-9]|1[0-2])$/.test(String(raw)))
    throw Object.assign(new RangeError('Choose a month from 1 to 12.'), { code: 'INVALID_MONTH' })
  return Number(raw)
}
export function bounds(profile, month = 0) {
  month = monthNumber(month)
  const year = profile.year
  const cutoff = profile.through || profile.days.at(-1)?.date || year + '-12-31'
  const lastMonth = Number(cutoff.slice(5, 7))
  if (month > lastMonth)
    throw Object.assign(new RangeError('This month is after the calendar cutoff.'), {
      code: 'FUTURE_MONTH',
    })
  const from = year + '-' + String(month || 1).padStart(2, '0') + '-01'
  const end = new Date(Date.UTC(year, month || 12, 0)).toISOString().slice(0, 10)
  const through = cutoff < end ? cutoff : end
  return { month, from, through, lastMonth, partial: through < end, cutoff }
}
export const seasonForMonth = (m) => Math.floor(((m + 9) % 12) / 3)
export const monthNames = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
export const monthLabel = (m, zh) => (m ? (zh ? m + '月' : monthNames[m - 1]) : zh ? '全年' : 'Year')
export const periodKey = (w) =>
  w.month ? Number(w.year) + '-' + String(monthNumber(w.month)).padStart(2, '0') : String(Number(w.year))
export function periodTitle(w, zh) {
  if (zh) return w.month ? w.year + ' 年 ' + w.month + ' 月总结' : w.year + ' 年度总结'
  return w.month ? monthNames[w.month - 1] + ' ' + w.year + ' in review' : w.year + ' in review'
}
export function periodLabel(w, zh) {
  return w.month
    ? zh
      ? w.year + ' 年 ' + w.month + ' 月'
      : monthNames[w.month - 1] + ' ' + w.year
    : String(w.year)
}
export function dayLabel(iso, zh) {
  const m = +iso.slice(5, 7),
    d = +iso.slice(-2)
  return zh ? m + ' 月 ' + d + ' 日' : monthNames[m - 1] + ' ' + d
}
const value = (n) => n.toLocaleString('en-US')
export function summaryLine(w, zh) {
  if (!w.total) {
    if (w.partial)
      return zh
        ? '截至 ' + dayLabel(w.through, true) + '，还没有贡献记录。'
        : 'No contributions recorded through ' + dayLabel(w.through, false) + '.'
    return zh
      ? (w.month ? '这个月' : '这一年') + '没有贡献记录。'
      : 'No contributions recorded this ' + (w.month ? 'month.' : 'year.')
  }
  if (w.month) {
    const first = w.busiest.date
    const amount = w.busiest.count
    if (w.active === 1)
      return zh
        ? dayLabel(first, true) + '是这个月唯一的活跃日。'
        : dayLabel(first, false) + ' was your only active day.'
    if (w.busiestTies === w.active)
      return zh
        ? '每个活跃日都有 ' + value(amount) + ' 次贡献。'
        : 'You made ' +
            value(amount) +
            (amount === 1 ? ' contribution' : ' contributions') +
            ' on each active day.'
    if (w.busiestTies > 1)
      return zh
        ? '有 ' + w.busiestTies + ' 天并列最高，每天 ' + value(amount) + ' 次贡献。'
        : w.busiestTies + ' days tied for the peak at ' + value(amount) + ' contributions each.'
    return zh
      ? dayLabel(first, true) + '最活跃，当天贡献了 ' + value(amount) + ' 次。'
      : dayLabel(first, false) + ' was your busiest day with ' + value(amount) + ' contributions.'
  }
  const peak = Math.max(...w.months)
  const m = w.months.indexOf(peak) + 1
  const ties = w.months.filter((n) => n === peak).length
  if (w.active === 1)
    return zh
      ? '这一年，唯一的活跃日是 ' + dayLabel(w.busiest.date, true) + '。'
      : 'Your only active day was ' + dayLabel(w.busiest.date, false) + '.'
  if (w.months.filter(Boolean).length === 1)
    return zh
      ? '所有贡献都集中在 ' + m + ' 月。'
      : 'All of your contributions were in ' + monthLabel(m, false) + '.'
  if (ties > 1)
    return zh
      ? '有 ' + ties + ' 个月并列最高，每月 ' + value(peak) + ' 次贡献。'
      : ties + ' months shared the peak with ' + value(peak) + ' contributions each.'
  const share = Math.round((peak * 100) / w.total)
  if (share === 100)
    return zh
      ? m + ' 月最活跃，共有 ' + value(peak) + ' 次贡献。'
      : monthLabel(m, false) + ' led with ' + value(peak) + ' contributions.'
  return zh
    ? m + ' 月最活跃，' + value(peak) + ' 次贡献占全年约 ' + share + '%。'
    : monthLabel(m, false) +
        ' led with ' +
        value(peak) +
        ' contributions, about ' +
        share +
        '% of your total.'
}
export const metrics = (w, zh) => [
  [value(w.total), zh ? '贡献次数' : w.total === 1 ? 'Contribution' : 'Contributions'],
  [value(w.active), zh ? '活跃天数' : w.active === 1 ? 'Active day' : 'Active days'],
  [value(w.longest), zh ? '最长连续天数' : 'Streak (days)'],
]
