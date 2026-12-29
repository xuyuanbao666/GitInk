// Tonal families for the ink edition. The mountain brush, trees and architecture
// use these inks at stroke time so unpainted silk stays visible between the marks.
const seasons = [
  {
    mist: '#f7f5ee',
    paper: '#f6f2e8',
    peak: '#49504e',
    wash: '#999f98',
    flowers: '#db9288',
    petals: '#ae5048',
  },
  {
    mist: '#f3f4ee',
    paper: '#edf0eb',
    peak: '#333f40',
    wash: '#788885',
    flowers: '#aab2a0',
    petals: '#596d66',
  },
  {
    mist: '#f7f3e7',
    paper: '#f6f2e8',
    peak: '#4e4a43',
    wash: '#a89b87',
    flowers: '#b85533',
    petals: '#863822',
  },
  {
    mist: '#f8f8f4',
    paper: '#e5eaec',
    peak: '#606971',
    wash: '#a7b4bb',
    flowers: '#fdfbf7',
    petals: '#972e2a',
  },
]

export function inkstone(season, hour, q, mix) {
  const family = seasons[season]
  const n = q.night
  const tint = (light, night) => mix(light, night, n)
  const bright = Math.max(0, Math.sin(((hour - 6) * Math.PI) / 12))
  const bare = season === 3
  return {
    inkWash: true,
    night: n,
    season,
    zenith: tint(mix(family.paper, '#b6b0a6', 0.096 + 0.1 * (1 - bright)), '#0b151d'),
    paper: tint(family.paper, '#273743'),
    haze: tint(mix(family.paper, '#ffe6cb', 0.17), '#596974'),
    warm: tint('#d2b18b', '#77634d'),
    sun: tint(bright > 0.8 ? '#ba5f49' : '#c23e2c', '#fffdeb'),
    sun2: tint(bright > 0.8 ? '#e3a587' : '#e7835f', '#edf1e9'),
    mist: tint(family.mist, '#7b8d96'),
    water: tint(mix(family.mist, '#87908d', bare ? 0.27 : 0.21), '#374a59'),
    ink: tint('#171e20', '#071119'),
    gold: tint('#967f5e', '#a89e84'),
    deep: tint('#222927', '#111d27'),
    blue: tint(family.peak, '#253540'),
    jade: tint(mix(family.peak, family.wash, 0.51), '#425661'),
    green: tint(family.wash, '#51606c'),
    ochre: tint(bare ? '#f5f6f2' : '#b5ab98', '#899288'),
    pine: tint('#1f2826', '#09141d'),
    leaf: tint('#444d49', '#20313b'),
    bloom: tint(family.flowers, bare ? '#ccd3d5' : '#9c8078'),
    shadow: tint(family.petals, '#733f39'),
    light: tint('#fffef9', '#d9e3e5'),
  }
}
