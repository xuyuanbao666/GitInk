import { paintBase } from './landscape.js'
self.onmessage = ({ data: { id, world, settings, w, h } }) => {
  try {
    const canvas = new OffscreenCanvas(w, h)
    paintBase(canvas, world, settings)
    const bitmap = canvas.transferToImageBitmap()
    self.postMessage({ id, bitmap }, [bitmap])
  } catch (e) {
    self.postMessage({ id, error: String(e) })
  }
}
