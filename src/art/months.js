import { viewMonth, plants } from '../scene.js'

// The month changes the wash, weather and silhouette even if a user paints
// all twelve scenes at the same hour. Colours leave room for undyed paper.
const months = [
  // season detail   distance    water     sun       falling pigment
  ['powder', 'alpine', '#c0d2e1', '#91b4c4', '#d67b54', '#f2faff'],
  ['blossom', 'alpine', '#e6ccc8', '#c2c5cd', '#c53325', '#af2b2c'],
  ['blossom', 'woods', '#f1cfbf', '#aec9b9', '#e25b40', '#d97a79'],
  ['rain', 'woods', '#b3c7c1', '#75a69f', '#d2d0bc', '#658476'],
  ['raceme', 'karst', '#d8cce3', '#8db8ad', '#c78975', '#916da8'],
  ['shower', 'karst', '#9ab8b8', '#669c99', '#dfddc7', '#829a7d'],
  ['fireflies', 'karst', '#b1cfce', '#689e99', '#d97b59', '#ae535e'],
  ['breeze', 'pinnacle', '#edc599', '#86acac', '#ce5127', '#988045'],
  ['down', 'woods', '#d4c8aa', '#98b0b2', '#e4c299', '#d0ad6a'],
  ['leaves', 'pinnacle', '#e9ba8c', '#b1aa90', '#b73614', '#a63214'],
  ['geese', 'woods', '#d9cdb8', '#a4b7bb', '#ca612d', '#ae692f'],
  ['snow', 'alpine', '#aabacb', '#758ead', '#d6ae95', '#fcf6ec'],
]

export function tintMonth(p, world, mix) {
  const month = viewMonth(world, p.season)
  if (!month) return p
  const [weather, range, sky, river, disk, accent] = months[month - 1]
  const n = p.night,
    fog = weather === 'rain' || weather === 'shower'
  const chroma = p.inkWash ? 1 : 0.46
  const air = (0.54 + 0.105 * world.scene.pigment) * chroma
  const light = mix(sky, '#1b3446', n)
  p.zenith = mix(p.zenith, light, air)
  p.paper = mix(p.paper, mix(sky, '#435365', n), air * 0.34)
  p.haze = mix(p.haze, light, air * (fog ? 0.87 : 0.59))
  p.mist = mix(p.mist, mix(river, '#758ba0', n), air * (fog ? 0.43 : 0.177))
  p.water = mix(p.water, mix(river, '#1a3140', n), 0.39 * chroma)
  p.sun = mix(p.sun, mix(disk, month === 9 ? '#fff4cd' : '#fffdef', n), fog ? 0.99 : 0.72)
  p.sun2 = mix(p.sun2, mix(disk, '#f7efdc', n), fog ? 0.92 : 0.32)
  p.bloom = mix(accent, p.mist, n * 0.28)
  p.shadow = mix(accent, p.ink, 0.24)
  p.month = month
  p.motif = plants[month - 1]
  p.range = range
  p.weather = weather
  p.rain = fog
  p.sunScale = month === 9 ? 1.32 : month === 1 ? 0.81 : fog ? 0.87 : month === 8 ? 1.17 : 1
  return p
}
