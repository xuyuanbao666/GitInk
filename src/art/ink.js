// A small Eulerian pigment field. Dragging pushes and loads the brush.
// Two fixed-time advection steps per frame let the wash feather along paper fibres.
import { clamp, random } from '../world.js'
const W = 425
export class Ink {
  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = W
    this.ctx = this.canvas.getContext('2d')
    this.age = 9
    this.history = null
    this.timer = 0
  }
  resize(ratio) {
    const h = clamp(Math.round(W / ratio), 90, 480)
    if (h === this.h) return
    this.h = this.canvas.height = h
    this.age = 9
    this.history = null
    this.raster = this.ctx.createImageData(W, h)
    const n = W * h,
      rand = random(6789)
    this.f = new Float32Array(n)
    this.g = new Float32Array(n)
    this.vx = new Float32Array(n)
    this.vy = new Float32Array(n)
    this.grain = Float32Array.from({ length: n }, () => rand() - 0.5)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < W; x++) {
        const k = W * y + x
        this.vx[k] =
          0.41 * Math.sin((x + y) * 0.117) + 0.23 * Math.cos(y * 0.219) + this.grain[k] * 0.33 + 0.09
        this.vy[k] =
          -0.32 * Math.sin((x + y) * 0.117) + 0.29 * Math.cos(x * 0.169) + this.grain[k] * 0.43
      }
    }
  }
  start(x, y) {
    this.history = [x * W, y * this.h]
  }
  move(x, y) {
    if (!this.history || !this.f) return
    const [u, v] = this.history,
      dx = x * W - u,
      dy = y * this.h - v
    const len = Math.hypot(dx, dy)
    if (len < 0.68) return
    if (this.age > 5) this.f.fill(0)
    this.age = 0
    const r = clamp(3.7 - len * 0.115, 1.04, 3.7)
    for (let i = 0; i <= len; i++) {
      const cx = u + (dx * i) / len,
        cy = v + (dy * i) / len
      const left = Math.max(1, Math.floor(cx - r)),
        right = Math.min(W - 2, Math.ceil(cx + r))
      const top = Math.max(1, Math.floor(cy - r)),
        end = Math.min(this.h - 2, Math.ceil(cy + r))
      for (let py = top; py <= end; py++)
        for (let px = left; px <= right; px++) {
          const idx = py * W + px,
            a = Math.max(0, 1 - ((px - cx) ** 2 + (py - cy) ** 2) / (r * r) + this.grain[idx] * 0.42)
          this.f[idx] = Math.min(1.35, this.f[idx] + a * 0.285)
        }
    }
    this.start(x, y)
  }
  advance() {
    const { f, g, vx, vy, h } = this
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x,
          dx = vx[i],
          dy = vy[i]
        const a = dx < 0 ? -1 : 1,
          b = dy < 0 ? -W : W,
          u = Math.abs(dx),
          v = Math.abs(dy)
        const along =
          (f[i] * (1 - u) + f[i + a] * u) * (1 - v) + (f[i + b] * (1 - u) + f[i + a + b] * u) * v
        const spread = (f[i - 1] + f[i + 1] + f[i - W] + f[i + W]) * 0.25
        g[i] = (along * 0.77 + spread * 0.23) * 0.953
      }
    }
    this.g = f
    this.f = g
  }
  draw(ctx, dt, n) {
    if (this.age > 5 || !this.f) return
    this.age += dt
    this.timer += dt
    while (this.timer > 1 / 28) {
      this.advance()
      this.timer -= 1 / 28
    }
    const {
      f,
      raster: { data },
      grain,
    } = this
    for (let i = 0, j = 0; i < f.length; i++, j += 4) {
      const a = Math.min(1, Math.pow(Math.max(0, f[i]), 0.78))
      data[j] = 10 + n * 239
      data[j + 1] = 37 + n * 160
      data[j + 2] = 41 + n * 50
      data[j + 3] = Math.floor(a * (145 + grain[i] * 68))
    }
    this.ctx.putImageData(this.raster, 0, 0)
    ctx.save()
    ctx.globalCompositeOperation = n > 0.5 ? 'screen' : 'multiply'
    ctx.drawImage(this.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.restore()
  }
}
