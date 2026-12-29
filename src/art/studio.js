import { layout, paintBase } from './landscape.js'
import { animate } from './motion.js'
import { clamp, daylight } from '../world.js'
import { Ink } from './ink.js'
import { warmInk, layersForWorker, studiesFor } from './impressions.js'

export function surface(width, height) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}

let worker,
  serial = 0
const work = new Map()
function failWorker() {
  worker?.terminate?.()
  worker = false
  for (const { fallback } of work.values()) fallback()
  work.clear()
}
const sent = new Set()
export async function paint(world, settings, w, h) {
  const ink = settings.style !== 'mineral'
  if (ink) await warmInk(studiesFor(world, settings))
  return new Promise((resolve, reject) => {
    const fallback = () => {
      try {
        const c = surface(w, h)
        paintBase(c, world, settings)
        resolve(c)
      } catch (error) {
        reject(error)
      }
    }
    if (worker === undefined && window.OffscreenCanvas && window.Worker) {
      try {
        worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
        worker.onmessage = ({ data: { id, bitmap, error } }) => {
          const job = work.get(id)
          work.delete(id)
          if (!job) return bitmap?.close()
          if (error) job.fallback()
          else job.resolve(bitmap)
        }
        worker.onerror = failWorker
      } catch {
        worker = false
      }
    }
    if (!worker) return fallback()
    if (ink) {
      const plates = layersForWorker()
      if (!plates) return fallback()
      const keys = Object.keys(plates).filter((k) => !sent.has(k))
      if (keys.length) {
        try {
          worker.postMessage({ plates: Object.fromEntries(keys.map((k) => [k, plates[k]])) })
          keys.forEach((k) => sent.add(k))
        } catch {
          return fallback()
        }
      }
    }
    const id = ++serial
    work.set(id, { resolve, fallback })
    worker.postMessage({
      id,
      world,
      settings: { season: settings.season, hour: settings.hour, style: settings.style },
      w,
      h,
    })
  })
}

// A wash fans out across the paper. The source painting stays intact underneath.
function wash(ctx, from, w, h, f) {
  const x = w * (f * 1.36 - 0.18),
    step = Math.max(1, h / 170)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(w, -2)
  for (let y = -2; y < h + step; y += step) {
    const v = y / h
    let edge =
      x +
      w *
        (0.042 * Math.sin(23 * v + 0.1) +
          0.013 * Math.sin(83 * v) +
          0.048 * Math.sin(4 * v) +
          0.008 * Math.cos(253 * v))
    ctx.lineTo(edge, y)
  }
  ctx.lineTo(w, h + step)
  ctx.closePath()
  ctx.clip()
  ctx.globalAlpha = 1 - f * f * f
  ctx.drawImage(from, 0, 0, w, h)
  ctx.restore()
}
function samePaint(frame, job) {
  return (
    frame?.image &&
    frame.world === job.world &&
    frame.image.width === job.w &&
    frame.image.height === job.h &&
    frame.settings.season === job.settings.season &&
    frame.settings.hour === job.settings.hour &&
    frame.settings.style === job.settings.style &&
    frame.settings.quality === job.settings.quality &&
    frame.settings.reducedMotion === job.settings.reducedMotion
  )
}

export class Studio {
  constructor(canvas, updated, failed) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })
    this.updated = updated
    this.failed = failed
    this.ink = new Ink()
    this.rings = []
    this.elapsed = 0
    this.dirty = true
    this.busy = false
  }
  request(world, settings, { smooth = false, instant = false } = {}) {
    const canvas = this.canvas
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.min(
      settings.quality === 'low' ? 1.18 : 2,
      devicePixelRatio || 1,
      Math.sqrt(3600000 / (w * h)),
    )
    this.next = {
      world,
      settings: { ...settings },
      w: Math.max(1, Math.round(w * ratio)),
      h: Math.max(1, Math.round(h * ratio)),
      smooth,
      instant,
    }
    this.flush()
  }
  async flush() {
    if (this.busy || !this.next) return
    this.busy = true
    const job = this.next
    this.next = null
    try {
      const { world, settings, w, h, smooth, instant } = job
      // Do not re-render on landing if the paper already fits. One additional
      // base layer keeps the recap and the full scroll interchangeable. The
      // frame belongs to this world object only, never another month or login.
      if (this.spare && this.spare.world !== world) {
        this.spare.image.close?.()
        this.spare = null
      }
      if (instant && samePaint(this, job)) {
        this.updated(this)
        return
      }
      const reuse = instant && samePaint(this.spare, job)
      const image = reuse ? this.spare.image : await paint(world, settings, w, h)
      if (reuse) this.spare = null
      if (this.next && !smooth) {
        image.close?.()
        return
      }
      this.from?.close?.()
      this.from = null
      if (
        instant &&
        this.image &&
        this.world === world &&
        (this.image.width !== w || this.image.height !== h)
      ) {
        this.spare?.image.close?.()
        this.spare = { world, image: this.image, settings: this.settings }
      } else this.from = this.image
      this.transition = instant || settings.reducedMotion ? 0 : smooth ? 1.26 : 0.98
      this.smooth = smooth
      this.blend = 0
      this.world = world
      this.settings = settings
      this.image = image
      this.geometry = layout(world, w / h)
      this.canvas.width = w
      this.canvas.height = h
      if (!settings.reducedMotion) this.ink.resize(w / h)
      this.rings = []
      this.dirty = true
      this.render(0)
      this.updated(this)
    } catch (e) {
      this.failed(e)
    } finally {
      this.busy = false
      this.flush()
    }
  }
  ripple(x, y) {
    this.rings.push({ x, y, water: y > this.geometry.lake / this.geometry.H, at: this.elapsed })
    if (this.rings.length > 8) this.rings.shift()
    this.dirty = true
  }
  render(dt) {
    if (!this.image) return
    const {
      ctx,
      canvas: { width: w, height: h },
      settings,
    } = this
    if (!settings.reducedMotion) this.elapsed += dt
    if (!this.dirty && settings.reducedMotion) return
    this.dirty = false
    if (this.from) {
      this.blend = this.transition > 0 ? clamp(this.blend + dt / this.transition) : 1
      if (this.blend >= 1) {
        this.from.close?.()
        this.from = null
      }
    }
    const f = this.blend * this.blend * (3 - 2 * this.blend)
    this.rings = this.rings.filter((q) => this.elapsed - q.at < 2.2)
    animate(ctx, this.image, this.world, settings, this.geometry, this.elapsed, {
      previous: this.smooth ? this.from : null,
      blend: f,
      rings: this.rings,
      ripples: !settings.reducedMotion && settings.quality !== 'low',
    })
    if (this.from && !this.smooth) wash(ctx, this.from, w, h, f)
    if (!settings.reducedMotion) this.ink.draw(ctx, dt, 1 - daylight(settings.hour))
  }
}
