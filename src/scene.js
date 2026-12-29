import { seasonForMonth } from './period.js'

// Light is expressed in local scene hours. The time slider always takes precedence.
export const monthHours = [10.7, 7.3, 6.8, 10.1, 15.3, 13.5, 11.2, 17.5, 19.7, 16.6, 7.8, 20.4]
export const monthStudies = ['jan-apr', 'may-aug', 'sep-dec']
export const plants = [
  'snowpine',
  'redplum',
  'peach',
  'willow',
  'wisteria',
  'iris',
  'lotus',
  'banana',
  'egret',
  'maple',
  'persimmon',
  'teahouse',
]
const titlesZh = [
  '松雪',
  '寒梅',
  '春桃',
  '烟柳',
  '紫藤',
  '竹雨',
  '荷风',
  '蕉荫',
  '芦月',
  '丹枫',
  '霜柿',
  '雪亭',
]
const titlesEn = [
  'Snow on pines',
  'Plum blossom',
  'Peach blossom',
  'Willows in mist',
  'Wisteria',
  'Bamboo in rain',
  'Lotus breeze',
  'Plantain shade',
  'Moon over reeds',
  'Red maple',
  'Frosted persimmons',
  'Snow pavilion',
]
export const sceneTitle = (month, zh) => (zh ? titlesZh : titlesEn)[month - 1]
export const monthHour = (month) => monthHours[month - 1] ?? 16.8
export const sheetForMonth = (m) => monthStudies[Math.floor((m - 1) / 4)]

// A manual season change keeps the early, middle or late character of the selected month.
export function viewMonth(world, season) {
  if (!world?.scene) return 0
  const m = world.scene.month
  return season === undefined ? m : ((season * 3 + 2 + (m % 3)) % 12) + 1
}

const limit = (x) => Math.max(0, Math.min(1, x))
// These are measured properties of this period. Repository metadata, the render
// time, the machine locale and contributions outside the period cannot affect them.
export function describeScene({
  month,
  months,
  total,
  active,
  longest,
  peaks,
  high,
  elapsed,
  quiet,
  signature,
  identity,
}) {
  const selected = month || (total ? months.indexOf(Math.max(...months)) + 1 : 3)
  const season = seasonForMonth(selected)
  const density = active / elapsed
  const strength = limit(Math.log1p(total) / Math.log(month ? 401 : 3201))
  const persistence = limit(Math.log1p(longest) / Math.log(month ? 19 : 61))
  const peakShare = total ? high / total : 0
  const center = total ? peaks.reduce((n, w) => n + w.position * w.value, 0) / total : 0.5
  const rest = quiet / elapsed
  const balance = (identity() - 0.5) * 0.45 + center - 0.5 + (signature() - 0.5) * (month ? 0.92 : 0.22)
  const bank = balance < 0 ? 1 : -1
  const opening = limit(0.28 + rest * 0.4 + (1 - density) * 0.23 + 0.16 * (identity() - 0.5))
  const peakMass = limit(0.26 * strength + 0.4 * peakShare + 0.21 * persistence + 0.13 * identity())
  const tallest = peaks.find((w) => w.value === high)
  const cliff = longest >= 4 && tallest?.streak >= 3
  const landform = cliff ? 'cascade' : density > 0.52 ? 'woods' : peakShare > 0.28 ? 'karst' : 'pinnacle'
  const family = ['karst', 'pinnacle', 'woods', 'cascade'][Math.floor(identity() * 4)]
  const side = identity() > 0.54
  const skiff = limit(0.22 + 0.53 * center + (identity() - 0.5) * 0.22 + (signature() - 0.5) * 0.57)
  const flock = total
    ? 1 + Math.min(8, Math.round(2 * Math.sqrt(density) + 4 * strength + identity() * 1.7))
    : 1
  const dwelling = (identity() + 0.38 * signature() + (month ? selected * 0.194 : 0)) % 1
  const estate =
    dwelling < 0.28 ? 'village' : dwelling < 0.53 ? 'temple' : dwelling < 0.79 ? 'gate' : 'pavilion'
  return {
    month: selected,
    season,
    hour: monthHour(month),
    center,
    density,
    strength,
    persistence,
    peakShare,
    opening,
    peakMass,
    bank,
    skiff,
    flock,
    estate,
    family,
    landform,
    bankPosition: 0.683 + 0.172 * signature(),
    bankWidth: 0.76 + 0.23 * identity() + 0.2 * signature(),
    treeSize: 0.94 + 0.17 * signature(),
    mist: limit(0.21 + 0.52 * rest + 0.2 * signature()),
    bend: (identity() - 0.5) * 0.29 + (center - 0.5) * 0.39,
    width: 0.7 + identity() * 0.5,
    sunlight: limit(0.52 * (1 - center) + 0.48 * identity() + (signature() - 0.5) * 0.72),
    birdLine: 0.165 + 0.13 * signature(),
    wind: side !== !!(month % 2) ? 1 : -1,
    sail: (selected === 8 || selected === 9 || dwelling > 0.79) && active > 0,
    harbor: Math.floor(signature() * 4),
    pigment: signature(),
    gap: rest,
  }
}
