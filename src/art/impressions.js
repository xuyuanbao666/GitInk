// The white in each study represents unsized paper. Treat optical density as a
// brush, so the sky, ground, weather and lights remain independent of the ink.
import { clamp } from '../world.js'
import { plants, monthStudies, sheetForMonth, viewMonth } from '../scene.js'
const baseStudies = ['crags', 'banks', 'groves', 'mists', 'valleys']
export const studies = [...baseStudies, 'falls', 'ranges', ...monthStudies]
export function studiesFor(world, settings) {
  if (!world.scene) return baseStudies
  return [...baseStudies, 'ranges', sheetForMonth(viewMonth(world, settings.season))]
}
const surfaces = new Map()
const pending = new Map()

// Coordinates are in the original studies. The last pair locates each peak,
// root, or point of contact with the river. These anchors do not move with light.
export const prints = {
  karst: ['ranges', 0, 0, 768, 512, 421, 27],
  cascade: ['ranges', 768, 0, 768, 512, 1334, 28],
  alpine: ['ranges', 0, 512, 768, 512, 418, 535],
  woods: ['ranges', 768, 512, 768, 512, 1337, 588],
  needle: ['crags', 0, 0, 560, 869, 338, 38],
  crown: ['crags', 571, 0, 613, 869, 904, 43],
  curling: ['crags', 1200, 0, 574, 869, 1487, 52],
  hill: ['valleys', 0, 60, 591, 800, 373, 142],
  wall: ['valleys', 595, 60, 583, 800, 902, 109],
  twins: ['valleys', 1184, 60, 590, 800, 1396, 152],
  gate: ['banks', 0, 0, 760, 492, 584, 449],
  village: ['banks', 766, 0, 770, 492, 1150, 448],
  temple: ['banks', 0, 510, 761, 510, 358, 960],
  pavilion: ['banks', 765, 510, 771, 510, 1132, 963],
  pine: ['groves', 0, 12, 625, 527, 110, 487],
  plum: ['groves', 633, 8, 621, 556, 1165, 517],
  bamboo: ['groves', 0, 617, 625, 601, 140, 1165],
  reed: ['groves', 630, 633, 624, 583, 954, 1166],
  far: ['mists', 0, 0, 1774, 409, 887, 383],
  rain: ['mists', 0, 467, 1774, 420, 887, 863],
  summit: ['falls', 0, 0, 1122, 694, 574, 646],
  gorge: ['falls', 0, 707, 1122, 695, 629, 1355],
}

// The anchor lies on the water line near the trunk, measured on each sheet.
const roots = [
  [156, 452],
  [112, 454],
  [103, 451],
  [112, 450],
  [110, 449],
  [109, 449],
  [165, 433],
  [95, 453],
  [100, 465],
  [127, 451],
  [99, 454],
  [126, 466],
]
plants.forEach((plant, i) => {
  const x = (i % 2) * 768,
    y = Math.floor((i % 4) / 2) * 512
  prints[plant] = [monthStudies[Math.floor(i / 4)], x, y, 768, 512, x + roots[i][0], y + roots[i][1]]
})

export function brew(source, create, key) {
  const w = source.width,
    h = source.height
  const canvas = create(w, h),
    ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(source, 0, 0)
  const field = ctx.getImageData(0, 0, w, h)
  const data = field.data
  const pigment = monthStudies.includes(key)
  // Retain mineral colour in petals and leaves. White paper contributes no
  // ink, so adjacent panels can be placed over either a pale or a night sky.
  // Preserve grey veins and dry marks, without adding a rectangular paper patch.
  const margin =
    key === 'mists' ? 0 : key === 'falls' ? 48 : key === 'groves' ? 24 : key === 'banks' ? 14 : 22
  for (let k = 0; k < data.length; k += 4) {
    if (pigment) {
      const floor = Math.min(data[k], data[k + 1], data[k + 2])
      const ink = clamp((249 - floor) / 228)
      const factor = ink > 0 ? 0.93 / ink : 0
      const black = 17 + (1 - ink) * 13
      data[k] = black + (data[k] - floor) * factor
      data[k + 1] = black + 2 + (data[k + 1] - floor) * factor
      data[k + 2] = black + 1 + (data[k + 2] - floor) * factor
      data[k + 3] = 255 * ink
      continue
    }
    const density = clamp((249 - (data[k] * 0.24 + data[k + 1] * 0.66 + data[k + 2] * 0.1)) / 224)
    data[k] = 15 + (1 - density) * 24
    data[k + 1] = 19 + (1 - density) * 26
    data[k + 2] = 20 + (1 - density) * 23
    const x = (k >> 2) % w
    const f = margin ? clamp(Math.min(x, w - x) / margin) : 1
    data[k + 3] = 255 * density * f * f * (3 - 2 * f)
  }
  ctx.putImageData(field, 0, 0)
  return canvas
}
export function registerInk(key, image) {
  if (image) surfaces.set(key, image)
}
export function hasInk(key) {
  return surfaces.has(key)
}
export function layersForWorker() {
  const entries = {}
  for (const [key, value] of surfaces) {
    if (typeof ImageBitmap === 'undefined' || !(value instanceof ImageBitmap)) return null
    entries[key] = value
  }
  return entries
}
let inline
export function warmInk(keys = studies) {
  if (typeof document === 'undefined') return Promise.resolve()
  if (!inline) inline = JSON.parse(document.getElementById('brush-library')?.textContent || '{}')
  return Promise.all(
    keys.map((key) => {
      if (surfaces.has(key)) return
      if (!pending.has(key)) {
        const prep = (async () => {
          const image = new Image()
          const url = inline[key] || new URL('ink/' + key + '.webp', document.baseURI).href
          await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Ink study timed out')), 7400)
            image.onload = () => {
              clearTimeout(timer)
              resolve()
            }
            image.onerror = () => {
              clearTimeout(timer)
              reject(new Error('Ink study unavailable'))
            }
            image.src = url
          })
          const material = brew(
            image,
            (w, h) => {
              const c = document.createElement('canvas')
              c.width = w
              c.height = h
              return c
            },
            key,
          )
          let plate = material
          if (typeof createImageBitmap === 'function') {
            try {
              plate = await createImageBitmap(material)
            } catch {}
          }
          registerInk(key, plate)
        })()
          .catch(() => {
            /* The procedural ink brush remains available offline. */
          })
          .finally(() => pending.delete(key))
        pending.set(key, prep)
      }
      return pending.get(key)
    }),
  )
}

export function press(ctx, kind, x, y, width, height, alpha = 1, flip = false) {
  const [key, sx, sy, sw, sh, u, v] = prints[kind]
  const sheet = surfaces.get(key)
  if (!sheet || alpha <= 0) return false
  const h = height || (width * sh) / sw
  ctx.save()
  ctx.globalAlpha *= clamp(alpha)
  ctx.translate(x, y)
  if (flip) ctx.scale(-1, 1)
  ctx.drawImage(sheet, sx, sy, sw, sh, ((sx - u) * width) / sw, ((sy - v) * h) / sh, width, h)
  ctx.restore()
  return true
}
