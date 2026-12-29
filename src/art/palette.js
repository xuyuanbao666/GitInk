import { tintMonth } from './months.js'
import { inkstone } from './inkstone.js'
import { clamp } from '../world.js'

const parse = (c) => parseInt(c.slice(1), 16)
export function mix(a, b, t) {
  let first = parse(a),
    second = parse(b),
    c = 0
  for (let i = 0; i < 24; i += 8)
    c |= Math.round(((first >> i) & 255) * (1 - t) + ((second >> i) & 255) * t) << i
  return '#' + (0x1000000 + c).toString(16).slice(-6)
}
// Paper, pigments, gold leaf and warm lantern light. The sky and the far mountains
// share pigments so distant edges dissolve into each other as the sun goes down.
const skies = [
  [
    '#ecd6c0',
    '#ffeed8',
    '#f9ccc0',
    '#dfa497',
    '#c74b32',
    '#ffac60',
    '#efe1ce',
    '#77a7a0',
    '#344e52',
    '#e5a66f',
  ],
  [
    '#a7cccf',
    '#f5efda',
    '#ffefd3',
    '#a0b6ab',
    '#dd6a39',
    '#ffc26a',
    '#f9f1da',
    '#47939a',
    '#254854',
    '#c2a364',
  ],
  [
    '#efdbba',
    '#f9edd3',
    '#ffe2ba',
    '#d69964',
    '#c93924',
    '#f98d42',
    '#f6e9cc',
    '#76a29a',
    '#183b42',
    '#be944c',
  ],
  [
    '#06162d',
    '#173855',
    '#537987',
    '#465675',
    '#fff6d2',
    '#d2efdb',
    '#83a8ac',
    '#1f5769',
    '#081829',
    '#f2b55d',
  ],
]
const land = [
  [
    '#113d49',
    '#1a6073',
    '#338582',
    '#719f85',
    '#c2ba75',
    '#133e3c',
    '#256454',
    '#faad9e',
    '#c85e51',
    '#fff0d5',
  ],
  [
    '#0c3843',
    '#135468',
    '#197a83',
    '#489479',
    '#a1bd79',
    '#0b3430',
    '#1a634b',
    '#83ae51',
    '#307963',
    '#cadc8a',
  ],
  [
    '#342c33',
    '#395c67',
    '#567770',
    '#959056',
    '#d4a149',
    '#393c32',
    '#706039',
    '#dd812d',
    '#a73421',
    '#f4bf59',
  ],
  [
    '#263d52',
    '#456a7a',
    '#7c9aa5',
    '#afc1c2',
    '#f6f5e5',
    '#234450',
    '#43606a',
    '#deddd1',
    '#922e28',
    '#faf8eb',
  ],
]
function theme(season, phase) {
  let [zenith, paper, haze, warm, sun, sun2, mist, water, ink, gold] = skies[phase]
  let [deep, blue, jade, green, ochre, pine, leaf, bloom, shadow, light] = land[season]
  const [t, n] = [
    [0.16, '#eaa0a4'],
    [0.06, '#629f98'],
    [0.32, '#eeb16b'],
    [0.39, '#c6dee0'],
  ][season]
  if (phase === 3) {
    ;[deep, blue, jade, green, ochre, pine, leaf, bloom, shadow, light] = [
      deep,
      blue,
      jade,
      green,
      ochre,
      pine,
      leaf,
      bloom,
      shadow,
      light,
    ].map((c, i) =>
      mix(
        c,
        [
          '#061528',
          '#0d324f',
          '#225670',
          '#255568',
          '#72a9ac',
          '#081724',
          '#193440',
          '#ada1aa',
          '#753824',
          '#9dbcbb',
        ][i],
        season === 3 ? 0.72 : 0.83,
      ),
    )
    if (season === 3) {
      paper = '#29405c'
      mist = '#9abccc'
      water = '#31546f'
    }
  } else {
    zenith = mix(zenith, n, t)
    paper = mix(paper, n, t * 0.28)
    haze = mix(haze, n, t * 0.45)
    if (phase === 0) {
      jade = mix(jade, '#374f70', 0.35)
      water = mix(water, '#988b8b', 0.29)
    }
    if (season === 3) {
      mist = '#f6f4e9'
      zenith = mix(zenith, '#b9cbd8', 0.45)
      paper = mix(paper, '#ecf4f5', 0.5)
      water = '#819faa'
    }
  }
  return {
    zenith,
    paper,
    haze,
    warm,
    sun,
    sun2,
    mist,
    water,
    ink,
    gold,
    deep,
    blue,
    jade,
    green,
    ochre,
    pine,
    leaf,
    bloom,
    shadow,
    light,
    night: phase === 3 ? 1 : 0,
  }
}
export function palette(season, hour, style = 'ink', world) {
  const stops = [
    [0, 3],
    [4.5, 3],
    [6.3, 0],
    [10, 1],
    [13.7, 1],
    [16.9, 2],
    [19.6, 3],
    [24, 3],
  ]
  let i = 1
  while (i < stops.length - 1 && hour > stops[i][0]) i++
  const [t0, a] = stops[i - 1],
    [t1, b] = stops[i]
  const u = clamp((hour - t0) / (t1 - t0)),
    t = u * u * (3 - 2 * u)
  const p = theme(season, a),
    q = theme(season, b)
  for (const k of Object.keys(p)) p[k] = k === 'night' ? p[k] * (1 - t) + q[k] * t : mix(p[k], q[k], t)
  const tone = style === 'mineral' ? { ...p, season } : inkstone(season, hour, p, mix)
  return world?.scene ? tintMonth(tone, world, mix) : tone
}
