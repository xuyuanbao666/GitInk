import { paintBase } from './landscape.js'
import { registerInk } from './impressions.js'
self.onmessage = ({ data: { id, world, settings, w, h, plates } }) => {
  if (plates) {
    for (const [key, bitmap] of Object.entries(plates)) registerInk(key, bitmap)
    return
  }
  try {
    const canvas = new OffscreenCanvas(w, h)
    paintBase(canvas, world, settings)
    const bitmap = canvas.transferToImageBitmap()
    self.postMessage({ id, bitmap }, [bitmap])
  } catch (e) {
    self.postMessage({ id, error: String(e) })
  }
}
