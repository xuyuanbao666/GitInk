import { clamp } from '../world.js'

export const SPACING = 1960
export const wrap = (x, n) => ((x % n) + n) % n
const ease = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt))
export function chapterKind(world, idx) {
  if (world.empty) return 'quiet'
  if (idx === world.maxIndex && world.peaks.length > 1) return 'summit'
  if (idx === 0) return 'river'
  const set = ['gorge', 'hall', 'gate', 'town', 'pavilion', 'river']
  return set[wrap(idx + 4, set.length)]
}

// Progress is continuous in both directions. The camera never snaps at a year boundary.
// A speed of one metre per second travels ten painted units per second at the middle bank.
export function journey(world, onFocus) {
  const visits = new Set(),
    n = world.peaks.length
  const s = {
    position: 0,
    dist: 0,
    focus: -1,
    auto: true,
    dir: 1,
    anchor: 0.328,
    y: 0.595,
    vy: 0,
    climb: 0,
    speed: 16,
    velocity: 16,
    boost: 0,
    turn: 0,
    age: 0,
    clock: 0,
    density: 1,
    trail: [],
  }
  let axis = { x: 0, y: 0, boost: false },
    next = 0
  function identify() {
    const i = wrap(Math.floor(s.position / SPACING + 0.5), n)
    if (i !== s.focus) {
      s.focus = i
      visits.add(i)
      onFocus?.(i)
    }
  }
  function jumpTo(i) {
    if (!Number.isFinite(i)) return
    s.position = wrap(Math.round(i), n) * SPACING
    s.trail = []
    s.age = 0
    s.turn = 0
    s.vy = 0
    s.boost = 0
    s.climb = 0
    s.dir = 1
    s.speed = 16
    s.velocity = 16
    s.anchor = 0.328
    next = 0
    identify()
    s.y = chapterKind(world, s.focus) === 'summit' ? 0.488 : 0.53
  }
  function setAuto(value) {
    s.auto = Boolean(value)
    if (s.auto && s.dir !== 1) reverse(1)
  }
  function setInput(input) {
    axis = {
      x: clamp(Number(input?.x) || 0, -1, 1),
      y: clamp(Number(input?.y) || 0, -1, 1),
      boost: !!input?.boost,
    }
  }
  function reverse(dir) {
    s.dir = dir
    s.turn = 1
    s.trail = []
    // Retain momentum until the signed velocity eases through zero.
  }
  function tick(dt, calm) {
    s.age += dt
    s.clock += dt
    if (!s.auto && axis.x * s.dir < -0.32) reverse(Math.sign(axis.x))
    const accel = s.auto ? 0 : Math.max(0, axis.x * s.dir)
    s.turn = Math.max(0, s.turn - dt * 2.55)
    s.boost = ease(s.boost, axis.boost ? 1 : 0, 5, dt)
    const nominal = calm ? 9.5 : 16.6
    const targetSpeed = nominal + (calm ? 10 : 18) * accel + s.boost * (calm ? 15 : 30)
    s.velocity = ease(s.velocity, s.dir * targetSpeed, s.velocity * s.dir < 0 ? 9.8 : 3.9, dt)
    s.speed = Math.abs(s.velocity)
    const change = dt * s.velocity * 10
    s.position += change
    s.dist += Math.abs(change) * 0.1
    s.anchor = ease(s.anchor, (s.dir > 0 ? 0.328 : 0.672) - s.dir * 0.065 * s.boost, 3.5, dt)
    const progress = s.position / SPACING
    const o = world.peaks[s.focus]
    // Take a higher line over busy weeks and descend toward the surface between peaks.
    const target =
      0.557 -
      0.065 * o.height +
      0.038 * Math.sin(progress * 6.28 + 1.2) +
      0.038 * Math.sin(progress * 11 + 0.24)
    if (s.auto) {
      const accel = clamp((target - s.y) * 5.7 - s.vy * 3.7, -0.55, 0.55)
      s.vy += dt * accel
    } else s.vy = ease(s.vy, -axis.y * (0.27 + 0.085 * s.boost), 6.9, dt)
    s.y = clamp(s.y + dt * s.vy, 0.333, 0.774)
    if ((s.y <= 0.333 && s.vy < 0) || (s.y >= 0.774 && s.vy > 0)) s.vy = 0
    s.climb = ease(s.climb, clamp(-s.vy * 3.3, -1, 1), 6, dt)
    next -= dt
    if (next <= 0) {
      next += 1 / 42
      s.trail.push({ p: s.position, y: s.y, t: s.clock })
      if (s.trail.length > 76) s.trail.shift()
    }
    identify()
  }
  function update(dt, settings = {}) {
    let remaining = clamp(Number(dt) || 0, 0, 0.25)
    while (remaining > 1e-6) {
      let step = Math.min(1 / 84, remaining)
      tick(step, settings.reducedMotion)
      remaining -= step
    }
    return s
  }
  function getStatus() {
    return {
      focus: s.focus,
      speed: s.speed,
      altitude: Math.max(1, (0.79 - s.y) * 405),
      auto: s.auto,
      boost: s.boost,
      heading: s.dir > 0 ? 90 : 270,
      distance: s.dist,
      visited: visits.size,
      total: n,
      direction: s.dir,
      kind: chapterKind(world, s.focus),
    }
  }
  jumpTo(0)
  return { jumpTo, setAuto, setInput, update, getStatus, state: s }
}
