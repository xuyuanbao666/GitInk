// Each strip is painted once, then moved at a different speed. Keep only nearby plates.
export function sheet(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  return canvas
}

export class Atlas {
  constructor(resolution, limit) {
    this.resolution = resolution
    this.limit = limit
    this.map = new Map()
    this.pixels = 0
    this.frame = 0
  }
  start() {
    this.frame++
  }
  get(key, w, h, draw, detail = 1) {
    let item = this.map.get(key)
    if (!item) {
      const density = detail * this.resolution
      const c =
        typeof OffscreenCanvas === 'function'
          ? new OffscreenCanvas(Math.ceil(w * density), Math.ceil(h * density))
          : sheet(w * density, h * density)
      // These surfaces are sampled every frame. Keep them as compositor textures.
      const ctx = c.getContext('2d')
      ctx.scale(c.width / w, c.height / h)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      const meta = draw(ctx) || {}
      if (!c.transferToImageBitmap) ctx.getImageData(0, 0, 1, 1)
      item = { c: c.transferToImageBitmap ? c.transferToImageBitmap() : c, w, h, meta }
      this.map.set(key, item)
      this.pixels += c.width * c.height
    }
    item.frame = this.frame
    return item
  }
  clean() {
    if (this.pixels <= this.limit) return
    const entries = [...this.map.entries()].sort((a, b) => a[1].frame - b[1].frame)
    for (const [key, item] of entries) {
      if (item.frame === this.frame || this.pixels <= this.limit) break
      this.pixels -= item.c.width * item.c.height
      if (item.c.close) item.c.close()
      else item.c.width = item.c.height = 1
      this.map.delete(key)
    }
  }
  dispose() {
    for (const { c } of this.map.values()) {
      if (c.close) c.close()
      else c.width = c.height = 1
    }
    this.map.clear()
    this.pixels = 0
  }
}
