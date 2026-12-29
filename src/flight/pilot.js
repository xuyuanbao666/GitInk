import { angleOf, cap, course, mix, smooth, TAU, turn } from './land.js'

const ease = (rate, dt) => 1 - Math.exp(-rate * dt)

// Fixed-size substeps keep steep cliffs and bridges safe at low frame rates.
// x = east, -z = north. Heading increases clockwise; right bank is negative.
export function createPilot(land, camera, root, onFocus) {
  const count = land.weeks.length,
    visited = new Set()
  const shrine = land.towers.find((t) => t.sky)
  const epic = shrine ? (shrine.index * TAU) / count : 0
  const summitPass = shrine && Math.abs(turn(epic)) > 0.68
  let x = 0,
    y = 0,
    z = 0,
    heading = 0,
    yawRate = 0,
    pitch = 0,
    bank = 0,
    camYaw = 0
  let auto = true,
    reduced = false,
    boost = 0,
    speed = 14.6,
    distance = 0,
    manualY = 14,
    focus = -1
  let steer = 0,
    lift = 0,
    accelerate = 0,
    previousFov = -1
  const state = {
    focus: 0,
    altitude: 0,
    speed: 0,
    heading: 0,
    boost: 0,
    auto: true,
    distance: 0,
    visited: 0,
    total: count,
  }
  const headTo = (at, ahead) => {
    const [px, pz] = course(at + ahead)
    return Math.atan2(px - x, z - pz)
  }
  const glance = (a) => {
    if (!auto || !summitPass || reduced) return 0
    const bearing = Math.atan2(shrine.x - x, z - shrine.z)
    const delta = turn(bearing - heading)
    const weight = smooth(1 - Math.abs(turn(a - epic)) / 0.38)
    return cap(delta, -0.94, 0.94) * weight * (camera.aspect < 0.8 ? 0.8 : 0.64)
  }
  const cruise = (a) => {
    const pass = smooth(Math.sin(2 * a - 0.99) * 0.68 + 0.28)
    const cloud = smooth(Math.sin(3 * a - 1.2) * 0.83 + 0.1)
    const aboveClouds = smooth(1 - Math.abs(turn(a - 1.288)) / 1.01)
    const ridge = smooth(1 - Math.abs(turn(a - 4.535)) / 0.91)
    const river =
      14.35 +
      3.05 * Math.sin(4 * a - 0.44) +
      2.1 * Math.sin(8 * a) +
      32 * pass * pass +
      19 * cloud * cloud +
      82 * aboveClouds +
      32 * ridge
    const temple = summitPass ? 13 + (shrine.y + 4) * smooth(1 - Math.abs(turn(a - epic)) / 0.66) : 0
    return Math.max(river, temple)
  }
  function clearPath(px, pz) {
    const span = 18 + speed * 0.94
    let height = land.safe(px, pz)
    for (let offset = 2.7; offset < span; offset += 2.7) {
      const bearing = heading + yawRate * Math.min(0.31, (offset * 0.36) / speed)
      const h = land.safe(px + Math.sin(bearing) * offset, pz - Math.cos(bearing) * offset)
      height = Math.max(height, h * smooth((span - offset) / (span - 6)))
    }
    return height + 5.15
  }
  function identify() {
    const current = Math.round((angleOf(x, z) / TAU) * count) % count
    if (focus !== current) {
      focus = current
      visited.add(focus)
      onFocus?.(current)
    }
  }
  function frameCamera(t) {
    const breath = reduced ? 0 : 0.075 * Math.sin(t * 2.4)
    root.position.set(x, y + breath, z)
    root.rotation.set(pitch, -heading, bank, 'YXZ')
    const back = 8.38 + boost * 0.47
    const cx = x - Math.sin(camYaw) * back,
      cz = z + Math.cos(camYaw) * back
    const depression = 0.204 * smooth((y - 26) / 118)
    const cameraY = Math.max(
      y + 3.08 + breath * 0.46 + back * depression * 0.89,
      land.floor(cx, cz) + 1.35,
    )
    camera.position.set(cx, cameraY, cz)
    const tilt = -0.071 - depression + pitch * 0.21
    camera.rotation.set(tilt, -camYaw, bank * (reduced ? 0.07 : 0.18), 'YXZ')
    const fov = (camera.aspect < 0.82 ? 63 : 55) + boost * (reduced ? 2 : 8)
    if (Math.abs(fov - previousFov) > 0.02) {
      camera.fov = fov
      camera.updateProjectionMatrix()
      previousFov = fov
    }
    state.focus = focus
    state.heading = ((((heading / TAU) * 360) % 360) + 360) % 360
    state.altitude = y
    state.speed = speed
    state.auto = auto
    state.distance = distance
    state.visited = visited.size
    state.boost = boost
  }
  function tick(dt) {
    boost = mix(boost, accelerate, ease(4.1, dt))
    speed = (reduced ? 10.7 : 14.6) + boost * (reduced ? 14.3 : 23.5)
    const a = angleOf(x, z)
    const r = Math.hypot(x, z)
    let targetRate = steer * (reduced ? 0.99 : 1.36)
    if (auto) {
      const target = headTo(a, 0.098 + boost * 0.045)
      targetRate = cap(turn(target - heading) * 3.95, -1.23, 1.23)
    } else if (r > 350) {
      const inward = turn(Math.atan2(-x, z) - heading)
      const bias = cap(inward * 1.38, -1.65, 1.65)
      targetRate = mix(targetRate, bias, smooth((r - 350) / 42))
    }
    yawRate = mix(yawRate, targetRate, ease(auto ? 6.7 : 5.4, dt))
    heading = turn(heading + yawRate * dt)
    camYaw += turn(heading + glance(a) - camYaw) * ease(8, dt)
    camYaw = turn(camYaw)
    const targetBank = cap(-yawRate * (auto ? 0.68 : 0.38), -0.56, 0.56) * (reduced ? 0.5 : 1)
    bank = mix(bank, targetBank, ease(5.6, dt))
    const travel = speed * dt,
      px = x + Math.sin(heading) * travel,
      pz = z - Math.cos(heading) * travel
    const border = Math.max(1, Math.hypot(px, pz) / 418),
      dx = px / border - x,
      dz = pz / border - z
    if (!auto) {
      if (lift > 0.05) manualY = Math.max(y, manualY)
      if (lift < -0.05) manualY = Math.min(y, manualY)
      manualY = cap(manualY + lift * dt * (14 + boost * 13), 4.6, 186)
    }
    const targetY = Math.max(auto ? cruise(a) : manualY, clearPath(x + dx, z + dz))
    const before = y
    const attraction = (targetY - y) * ease(targetY > y ? 3.5 : 1.92, dt)
    y += cap(attraction, -dt * (17 + boost * 13), dt * (23 + boost * 17))
    // Spending a little speed on the climb is smoother than snapping over an
    // almost vertical cliff. This also protects the camera when cresting a ridge.
    let progress = 1
    if (y < land.safe(x + dx, z + dz) + 3.3) {
      let left = 0,
        right = 1
      for (let i = 0; i < 8; i++) {
        const mid = (left + right) * 0.5
        if (y >= land.safe(x + dx * mid, z + dz * mid) + 3.3) left = mid
        else right = mid
      }
      progress = left
    }
    x += dx * progress
    z += dz * progress
    distance += travel * progress
    speed = Math.hypot(travel * progress, y - before) / dt
    const climb = Math.atan2(y - before, Math.max(0.001, travel))
    pitch = mix(pitch, cap(climb * 0.32, -0.18, 0.24), ease(3.8, dt))
  }
  function jumpTo(index) {
    if (!Number.isFinite(index)) return
    const a = ((((Math.round(index) % count) + count) % count) * TAU) / count
    ;[x, z] = course(a)
    heading = headTo(a, 0.113)
    camYaw = heading + glance(a)
    yawRate = pitch = bank = boost = 0
    speed = 14.6
    y = manualY = Math.max(clearPath(x, z), cruise(a))
    identify()
    frameCamera(0)
  }
  function update(dt, t, settings) {
    reduced = !!settings.reducedMotion
    let remaining = cap(dt, 0, 0.25)
    while (remaining > 1e-5) {
      const step = Math.min(remaining, 1 / 60)
      tick(step)
      remaining -= step
    }
    identify()
    frameCamera(t)
    return { bank, boost, speed, settings }
  }
  jumpTo(0)
  return {
    update,
    jumpTo,
    setAuto(enabled) {
      if (auto === !!enabled) return
      auto = !!enabled
      manualY = y
      state.auto = auto
    },
    setInput(input) {
      steer = cap(Number(input?.x) || 0, -1, 1)
      lift = cap(Number(input?.y) || 0, -1, 1)
      accelerate = cap(Number(input?.boost) || 0, 0, 1)
    },
    getStatus: () => ({ ...state }),
  }
}
