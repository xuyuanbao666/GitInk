// All distances in the flying landscape are metres. Both the pilots and the
// renderer sample the same triangulated heightfield, including building pads.
export const TAU = 2 * Math.PI
export const SPAN = 960
export const cap = (x, a, b) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + t * (b - a)
export const angleOf = (x, z) => (Math.atan2(-z, x) + TAU) % TAU
export const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export const smooth = (x) => ((x = cap(x, 0, 1)), x * x * (3 - 2 * x))

export function random(seed) {
  let n = seed | 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0
    let x = n ^ (n >>> 16)
    x = Math.imul(x, 0x21f0aaad)
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
    return ((x ^ (x >>> 15)) >>> 0) / 4294967296
  }
}

export function noiseTable(seed) {
  const next = random(seed),
    table = new Float32Array(65536)
  for (let i = 0; i < table.length; i++) table[i] = next()
  return (x, y, period = 256) => {
    let i = Math.floor(x),
      j = Math.floor(y),
      mask = period - 1
    x -= i
    y -= j
    x = x * x * (3 - 2 * x)
    y = y * y * (3 - 2 * y)
    const il = i & mask,
      ir = (i + 1) & mask,
      jt = (j & mask) << 8,
      jb = ((j + 1) & mask) << 8
    return mix(mix(table[il + jt], table[ir + jt], x), mix(table[il + jb], table[ir + jb], x), y)
  }
}

export const radius = (a) => 240 + 12 * Math.cos(4 * a) - 7 * Math.cos(7 * a) + 4 * Math.cos(9 * a)
export const course = (a, offset = 0) => {
  const r = radius(a) + offset
  return [r * Math.cos(a), -r * Math.sin(a)]
}
export const offsetFromRiver = (x, z) => Math.hypot(x, z) - radius(angleOf(x, z))

// The projection angle is a little ahead of the traveller so that selecting a
// week in the atlas frames its summit rather than putting it behind the camera.
export const approach = 0.36

export function createLand(world, high) {
  const seed = world.seed >>> 0
  const grid = high ? 448 : 288,
    stride = grid + 1,
    count = stride * stride,
    step = SPAN / grid
  const heights = new Float32Array(count),
    ridges = new Float32Array(count)
  const nx = new Float32Array(count),
    nz = new Float32Array(count)
  const noise = noiseTable(seed),
    rng = random(seed ^ 0x59a08)
  const rand = (a, b) => mix(a, b, rng())
  const half = SPAN * 0.5
  const idx = (x) => cap(Math.floor((x + half) / step), 0, grid - 1)
  const pos = (i) => (i - grid / 2) * step
  const get = (x, z) => {
    const a = idx(x),
      b = idx(z),
      u = (x - pos(a)) / step,
      v = (z - pos(b)) / step
    const k = a + b * stride
    if (u + v < 1) return heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + stride] * v
    return (
      heights[k + 1 + stride] * (u + v - 1) + heights[k + 1] * (1 - v) + heights[k + stride] * (1 - u)
    )
  }
  const stamp = (x, z, range, fn) => {
    const i0 = idx(x - range),
      i1 = idx(x + range) + 1,
      j0 = idx(z - range),
      j1 = idx(z + range) + 1
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(i + j * stride, pos(i), pos(j))
  }
  const terrace = (x, z, r, level) => {
    stamp(x, z, r + 6, (k, a, b) => {
      const dist = Math.hypot(x - a, z - b)
      heights[k] = mix(level, heights[k], smooth((dist - r) / 5))
    })
  }

  // A shared displacement field carves entire families of karst cliffs rather
  // than treating each hill as an isolated cone or a regular heightmap bump.
  for (let j = 0; j <= grid; j++)
    for (let i = 0; i <= grid; i++) {
      const x = pos(i),
        z = pos(j),
        k = i + j * stride
      nx[k] = x + (noise(x / 30, z / 27) - 0.5) * 14 + (noise(x / 7, z / 5) - 0.5) * 5
      nz[k] = z + (noise(78 + x / 25, z / 21) - 0.5) * 15 + (noise(53 + x / 8, z / 6) - 0.5) * 5
    }
  function crag(x, z, w, d, h, rotation, shape) {
    w = Math.max(w, 0.224 * h)
    d = Math.max(d, 0.165 * h)
    const c = Math.cos(rotation),
      s = Math.sin(rotation)
    stamp(x, z, Math.max(w, d) + 12, (k) => {
      const u = nx[k] - x,
        v = nz[k] - z
      const a = (u * c + v * s) / w,
        b = (v * c - u * s) / d
      const r = a * a + b * b
      if (r >= 1) return
      let ridge = 1 - Math.pow(r, shape)
      ridge *= ridge * h
      ridges[k] = Math.max(ridge, ridges[k])
    })
  }
  function cluster(x, z, w, h, n) {
    const angle = rand(0, TAU)
    crag(x, z, w, w * rand(0.48, 0.86), h, angle, rand(0.48, 1.28))
    for (let j = 0; j < n; j++) {
      const a = rand(0, TAU),
        radius = rand(0.23, 0.74),
        size = w * rand(0.33, 0.92)
      crag(
        x + Math.cos(a) * radius * w,
        z + Math.sin(a) * radius * w,
        size,
        size * rand(0.3, 0.7),
        h * (1 - radius * 0.33) * rand(0.37, 1),
        angle + rand(-0.27, 0.27),
        rand(0.6, 1.53),
      )
    }
  }
  for (let i = 0; i < 64; i++) {
    const a = rand(0, TAU),
      r = rand(0, 155)
    cluster(Math.cos(a) * r, Math.sin(a) * r, rand(26, 68), rand(26, 98) * (1.53 - r / 205), 4)
  }
  for (let i = 0; i < 158; i++) {
    const a = rand(0, TAU),
      r = rand(310, 483)
    cluster(Math.cos(a) * r, Math.sin(a) * r, rand(23, 92), rand(32, 138), 4)
  }
  for (let i = 0; i < 73; i++) {
    const a = rand(0, TAU),
      side = rng() < 0.5 ? 1 : -1
    const [x, z] = course(a, side * rand(45, 85))
    cluster(x, z, rand(15, 43), rand(15, 59), 3)
  }

  const weeks = world.peaks.length ? world.peaks : [{ value: 0, height: 0, streak: 0 }]
  const summits = weeks.map((week, i) => {
    const a = (approach + (TAU * i) / weeks.length) % TAU,
      side = i % 2 === 0 ? 1 : -1
    const [x, z] = course(a, side * (i === 0 ? 56 : rand(57, 78)))
    const h = 34 + 104 * cap(week.height, 0, 1)
    cluster(x, z, rand(27, 46), h, 6)
    return { x, z, a, side, h, week, i }
  })

  // Rapids are cut into the same terrain used by the collision sampler.
  const cascades = []
  let nextFall = 0
  for (const summit of summits) {
    if (summit.i < nextFall) continue
    nextFall = summit.i + Math.max(1, Math.ceil(weeks.length / 8))
    const a = summit.a - 0.041,
      side = summit.side
    const [x, z] = course(a, side * 55)
    const maxHeight = 20 + Math.min(43, summit.h * 0.4)
    crag(x, z, 20, 30, maxHeight, -a, 1.35)
    cascades.push({ a, side, width: 1.65 + Math.min(4, (summit.week.streak || 1) * 0.36) })
  }
  const riverWidth = (a) => 31 + 4 * Math.cos(11 * a) + Math.sin(8 * a) * 3 + 2 * Math.cos(17 * a)
  for (let j = 0; j <= grid; j++)
    for (let i = 0; i <= grid; i++) {
      const k = i + j * stride,
        x = pos(i),
        z = pos(j),
        a = angleOf(x, z)
      const r = Math.hypot(x, z),
        d = r - radius(a),
        outer = Math.abs(d)
      const shelf = outer - riverWidth(a) + 9 * (noise(x / 12, z / 12) - 0.5)
      const ledges = noise(x / 6, z / 7) * 2.7 + noise(x / 17, z / 19) * 8 + noise(x / 48, z / 42) * 13
      const relief = ridges[k] * (0.81 + noise(x / 7, z / 8) * 0.15 + noise(x / 3, z / 4) * 0.1)
      // Reserve a gap between two ridges for the rising sun at the landing.
      const gap =
        d > 0
          ? 1 -
            0.56 * smooth(1 - Math.abs(x - 215) / 86) * smooth((z + 410) / 145) * smooth((-z - 110) / 64)
          : 1
      const floor = shelf * 0.62 - 1.6
      const h = Math.min(7, floor) + smooth((shelf - 3) / 21) * (ledges * 0.57 + relief * gap)
      const opening =
        smooth((0.36 - Math.abs((249 - x) / Math.max(1, -z) - 0.26)) / 0.27) * smooth((-z - 77) / 31)
      const threshold = 7 - z * (0.033 + 0.104 * noise(x / 34, z / 22) + 0.023 * noise(x / 8, z / 3))
      const soften = smooth((r - 427) / 31)
      heights[k] = mix(Math.max(-12, mix(h, Math.min(h, threshold), opening)), 8, soften)
    }

  // Each waterfall gets a real channel extending to the shallows. Carving it
  // first lets all later geometry and collision probes see the same ledges.
  for (const fall of cascades) {
    const { a, side } = fall
    const [mx, mz] = course(a)
    const end = riverWidth(a) - 4,
      top = end + 29,
      h = cap(get(...course(a, side * top)), 24, 82)
    const c = Math.cos(a),
      s = Math.sin(a)
    const [cx, cz] = course(a, side * top)
    Object.assign(fall, { end, top, h })
    stamp(cx, cz, 40, (k, x, z) => {
      const v = ((x - mx) * c - (z - mz) * s) * side
      const u = (x - mx) * s + (z - mz) * c
      const f = (v - end) / (top - end)
      const weight =
        smooth((fall.width + 11 - Math.abs(u)) / 8) *
        smooth((f + 0.16) / 0.22) *
        smooth((1.4 - f) / 0.39)
      const y =
        -1.7 +
        (h + 1.7) *
          (0.22 * smooth((f - 0.035) / 0.31) + 0.74 * smooth((f - 0.54) / 0.39) + 0.04 * smooth(f))
      const rough =
        smooth((Math.abs(u) - fall.width * 0.55) / 6.3) * (0.22 + 0.8 * noise(x / 2, z / 2)) * 7
      heights[k] = mix(heights[k], y + rough, weight)
    })
  }

  // Composition anchors on the first bend, plus smaller settlements seeded by
  // the repository list. Landmarks are flattened into the DEM before meshing.
  const placements = []
  const towers = [],
    towns = [],
    groves = []
  const island = (a, offset, w, d, level) => {
    const [x, z] = course(a, offset)
    stamp(x, z, Math.max(w, d) + 3, (k, px, pz) => {
      const dx = px - x,
        dz = pz - z
      const u = (dx * Math.cos(a) - dz * Math.sin(a)) / w
      const v = (dz * Math.cos(a) + dx * Math.sin(a)) / d
      const f = 1 - u * u - v * v + (noise(px * 0.1, pz * 0.1) - 0.5) * 0.21
      const h = f * (level + 3) - 1
      heights[k] = Math.max(heights[k], h)
    })
    return [x, z]
  }
  const building = (kind, x, z, h, yaw, r) => {
    const y = Math.min(11, Math.max(get(x, z) - 0.2, 1.4))
    terrace(x, z, r, y)
    placements.push({ kind, x, y: y - 0.08, z, yaw, height: h })
    return { x, z, y, h, r, yaw, kind }
  }

  function pagoda(a, offset, h) {
    const [x, z] = island(a, offset, 11.7, 18, rand(4, 7))
    towers.push(building('pagoda', x, z, h, Math.PI / 4 - a, h * 0.26))
    groves.push({ x, z, spread: 18, n: 36, spring: 0.59 })
  }
  pagoda(0.177, -24.5, 18.8)
  pagoda(0.823, 28, 21)
  pagoda(2.976, -28, 25)
  pagoda(4.86, 27, 18)
  pagoda(5.77, -33, 27)

  // Crown the busiest week with a mountaintop sanctuary. Avoid resting it on
  // the cliff's stream by searching the far side of the summit.
  let skySpan = null
  if (world.maxIndex >= 0 && summits[world.maxIndex]) {
    const peak = summits[world.maxIndex]
    let high = -1,
      skyX = peak.x,
      skyZ = peak.z
    for (let i = 0; i <= 14; i += 2)
      for (let j = -9; j <= 9; j += 2) {
        const x = peak.x - i * Math.sin(peak.a) + j * Math.cos(peak.a)
        const z = peak.z - i * Math.cos(peak.a) - j * Math.sin(peak.a)
        const altitude = get(x, z)
        if (altitude > high) {
          high = altitude
          skyX = x
          skyZ = z
        }
      }
    if (high > 45) {
      const y = high - 5.1
      const buttress = (x, z, alt, r) => {
        stamp(x, z, r + 42, (k, p, q) => {
          const d = Math.max(0, Math.hypot(p - x, q - z) - r)
          const wrinkle = noise(p / 11, q / 14) * 0.62 + noise(p / 5.3, q / 4.1) * 0.38
          const slope = alt - 0.15 - d * (2.7 + 2.34 * wrinkle)
          heights[k] = Math.max(heights[k], slope)
        })
      }
      const shrine = {
        x: skyX,
        y,
        z: skyZ,
        yaw: peak.a,
        kind: 'pagoda',
        h: 19.6,
        r: 4.9,
        sky: true,
        index: peak.i,
      }
      towers.push(shrine)
      placements.push({ kind: 'pagoda', x: skyX, y: y - 0.085, z: skyZ, yaw: peak.a, height: shrine.h })
      buttress(skyX, skyZ, y, 4.9)
      terrace(skyX, skyZ, 5.6, y)
      groves.push({ x: skyX, z: skyZ, spread: 9, n: 14, spring: 0.07 })
      // A hanging walk to a smaller summit, on the far side of the river bank.
      const c = Math.cos(peak.a),
        s = Math.sin(peak.a)
      const vx = peak.side * c * 49 - s * 37,
        vz = -peak.side * s * 49 - c * 37,
        run = Math.hypot(vx, vz)
      const dx = vx / run,
        dz = vz / run,
        gx = skyX + vx,
        gz = skyZ + vz,
        gy = y - 10
      const gate = {
        x: gx,
        z: gz,
        y: gy,
        kind: 'gate',
        h: 8.6,
        r: 5.7,
        yaw: Math.atan2(-dx, -dz),
        sky: true,
      }
      towns.push(gate)
      placements.push({ kind: 'gate', x: gx, y: gy - 0.055, z: gz, yaw: gate.yaw, height: gate.h })
      buttress(gx, gz, gy, 5.2)
      terrace(gx, gz, 5.3, gy)
      groves.push({ x: gx, z: gz, spread: 12, n: 13, spring: 0.3 })
      const length = run - 8.8
      const height = (t) => mix(y + 0.32, gy + 0.24, t) - Math.sin(t * Math.PI) * 5.8
      const ox = skyX + dx * 4.15,
        oz = skyZ + dz * 4.15
      skySpan = { x: ox, z: oz, dx, dz, length, height }
      stamp(ox + dx * length * 0.5, oz + dz * length * 0.5, length * 0.7, (k, p, q) => {
        const t = ((p - ox) * dx + (q - oz) * dz) / length,
          gap = Math.abs((p - ox) * dz - (q - oz) * dx)
        if (t < 0 || t > 1) return
        const relief = height(t) - smooth(Math.min(t, 1 - t) * 6) * (38 + 18 * noise(p / 8, q / 11))
        const alpha = smooth((21 - 8 * Math.abs(0.5 - t) - gap) / 15)
        heights[k] = mix(
          heights[k],
          Math.min(heights[k], relief),
          alpha * smooth(Math.min(t, 1 - t) * 6),
        )
      })
    }
  }

  const bridges = []
  for (const a of [0.51, 1.94, 3.52, 5.34]) {
    const w = riverWidth(a) + 1.5
    placements.push({
      kind: 'bridge',
      x: course(a)[0],
      y: 0,
      z: course(a)[1],
      width: w * 2,
      yaw: a,
      height: 8.8,
    })
    bridges.push({ a, w })
    for (const side of [-1, 1]) {
      const [x, z] = course(a, side * w)
      terrace(x, z, 3.8, 0.81)
      groves.push({ x, z, spread: 17, n: 20, spring: 0.46 })
    }
  }
  const repos = world.repos || []
  const townCount = Math.max(4, Math.min(15, repos.length))
  for (let i = 0; i < townCount; i++) {
    const a = i === 0 ? 0.156 : (0.23 + (i * TAU) / townCount) % TAU
    if (bridges.some((b) => Math.abs(turn(b.a - a)) < 0.09)) continue
    const side = i % 2 === 0 ? 1 : -1
    const [x, z] = course(a, side * (riverWidth(a) + 7.3))
    if (
      towers.some((t) => Math.hypot(t.x - x, t.z - z) < 25) ||
      towns.some((t) => Math.hypot(t.x - x, t.z - z) < 18.2)
    )
      continue
    const h = 4.6 + Math.min(1.6, Math.log2(1 + (repos[i]?.stars || 0)) * 0.214)
    const yaw = (-side * Math.PI) / 2 + a
    const inCascade = (angle) =>
      cascades.some((f) => f.side === side && Math.abs(turn(f.a - angle)) < 0.083)
    if (inCascade(a)) continue
    towns.push(building(i % 3 === 2 ? 'gate' : 'house', x, z, h, yaw, 5.6))
    for (let j = 1; j <= 3; j++) {
      const aa = a + (j % 2 === 0 ? -1 : 1) * 0.071 * Math.ceil(j / 2)
      const [px, pz] = course(aa, side * (riverWidth(aa) + rand(6, 9)))
      if (
        towers.some((t) => Math.hypot(t.x - px, t.z - pz) < 18.2) ||
        bridges.some((b) => Math.abs(turn(aa - b.a)) < 0.077) ||
        towns.some((t) => Math.hypot(t.x - px, t.z - pz) < 18.2) ||
        inCascade(aa)
      )
        continue
      towns.push(building('house', px, pz, rand(3.6, 5.7), yaw + rand(-0.3, 0.3), 4.9))
    }
    groves.push({ x, z, spread: 21, n: 30, spring: 0.39 })
  }
  const structures = [...towers, ...towns]
  for (const b of structures) {
    // A conservative foundation includes the cell on the far side of each
    // footprint corner. No tile of the hillside should protrude indoors.
    const c = Math.cos(b.yaw),
      s = Math.sin(b.yaw)
    stamp(b.x, b.z, b.h + step * 2, (k, x, z) => {
      const dx = x - b.x,
        dz = z - b.z
      const gap =
        b.kind === 'pagoda'
          ? Math.hypot(dx, dz) - b.h * 0.184
          : Math.max(Math.abs(dx * c - dz * s) - b.h * 0.83, Math.abs(dx * s + dz * c) - b.h * 0.54)
      heights[k] = mix(b.y, heights[k], smooth((gap - step * 1.1) / 1.8))
    })
  }

  const paths = []
  for (const b of structures) {
    if (b.sky) continue
    const a = angleOf(b.x, b.z)
    const approach = offsetFromRiver(b.x, b.z) > 0 ? -1 : 1
    const swivel = b.kind === 'pagoda' ? 0.49 : 0
    const dx = Math.cos(a - swivel) * approach,
      dz = -Math.sin(a - swivel) * approach
    const landing = 1.34 * step
    const start = (b.kind === 'pagoda' ? b.h * 0.207 : b.h * 0.604) + landing
    const width = b.kind === 'pagoda' ? 2.8 : 1.97
    const run = Math.max(b.y * 1.13, 4.1)
    let end = start + run
    while (end < start + 16 && get(b.x + dx * end, b.z + dz * end) > 0.38) end += 0.55
    if (end >= start + 16) continue
    const y = b.y + 0.08
    const x = b.x + dx * start,
      z = b.z + dz * start,
      length = end - start
    paths.push({ x, z, y, dx, dz, length, width, landing, towerHeight: b.kind === 'pagoda' ? b.h : 0 })
    stamp(b.x, b.z, end + 3, (k, p, q) => {
      const u = (p - x) * dx + (q - z) * dz,
        v = Math.abs((p - x) * dz - (q - z) * dx)
      const edge =
        smooth((width * 0.5 + step * 1.35 + 2 - v) / 2) * smooth((length + step * 1.44 - u) / step)
      if (u > -landing - 0.3)
        heights[k] = mix(heights[k], mix(b.y, -0.78, cap((u + 0.55) / (length + 0.55), 0, 1)), edge)
    })
  }
  // Keep the entire interpolated footprint stable after adjoining paths have
  // been graded. A triangle can extend up to one diagonal beyond a corner.
  for (const b of structures) {
    const c = Math.cos(b.yaw),
      s = Math.sin(b.yaw)
    const [w, d] = b.kind === 'house' ? [0.817, 0.553] : b.kind === 'gate' ? [0.609, 0.1] : [0.15, 0.12]
    const overhang = b.kind === 'house' ? 0.94 : 0.44
    stamp(b.x, b.z, b.h + step * 2, (k, x, z) => {
      const u = Math.max(0, Math.abs((x - b.x) * c - (z - b.z) * s) - b.h * w)
      const v = Math.max(0, Math.abs((x - b.x) * s + (z - b.z) * c) - b.h * d)
      const gap = Math.hypot(u, v)
      if (gap > Math.SQRT2 * step) return
      const f = smooth(gap / step)
      heights[k] = cap(heights[k], b.y - overhang * f, b.y + 0.26 * f)
    })
  }
  for (const { a, w } of bridges)
    for (const direction of [-1, 1]) {
      const [x, z] = course(a, direction * w)
      stamp(x, z, step + 1.4, (k, u, v) => {
        if (Math.hypot(x - u, z - v) < Math.SQRT2 * step) heights[k] = cap(heights[k], 0.14, 0.86)
      })
    }
  for (let i = 0; i < 15; i++) {
    const a = i === 0 ? 0.143 : (i * TAU) / 15 + 0.12
    if (bridges.some((b) => Math.abs(turn(b.a - a)) < 0.06)) continue
    const [x, z] = course(a, i === 0 ? 9 : rand(-12, 12))
    if (get(x, z) > -2) continue
    placements.push({
      kind: 'boat',
      x,
      y: 0,
      z,
      yaw: i === 0 ? 1.19 : a + rand(-1.4, 1.4),
      height: rand(2.6, 4.1),
    })
  }

  const trees = []
  function tree(x, z, chance, height) {
    const y = get(x, z)
    if (
      y < 0.7 ||
      towers.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 1.4) ||
      (z > towers[0].z &&
        z < towers[0].z + 19 &&
        Math.abs(x - towers[0].x - (z - towers[0].z) * 0.53) < 4.9) ||
      cascades.some(
        (f) =>
          Math.abs(turn(f.a - angleOf(x, z))) < 0.023 && Math.sign(offsetFromRiver(x, z)) === f.side,
      ) ||
      towns.some((t) => Math.hypot(t.x - x, t.z - z) < t.r) ||
      paths.some(
        (p) =>
          Math.abs((x - p.x) * p.dz - (z - p.z) * p.dx) < p.width * 0.5 + 1.3 &&
          Math.hypot(x - p.x, z - p.z) < p.length + 1,
      ) ||
      trees.some((t) => Math.abs(t.x - x) < 2.3 && Math.abs(t.z - z) < 2.3)
    )
      return
    const item = {
      kind: rng() < chance ? 'maple' : 'pine',
      x,
      y: y - 0.33,
      z,
      height,
      yaw: rand(0, TAU),
    }
    trees.push(item)
    placements.push(item)
  }
  for (const g of groves)
    for (let k = 0; k < g.n * (high ? 1 : 0.58); k++)
      tree(g.x + rand(-g.spread, g.spread), g.z + rand(-g.spread, g.spread), g.spring, rand(3.3, 8.3))
  for (let i = 0; i < 920 && trees.length < (high ? 620 : 335); i++) {
    const a = rand(0, TAU)
    const [x, z] = course(a, (rng() < 0.5 ? -1 : 1) * (riverWidth(a) + rand(4, 46)))
    tree(x, z, 0.21, rand(3.4, 10))
  }

  // The flight clearance map includes the nearest stems, tiled roofs and
  // bridge parapets. A little margin is kept around the sword and camera.
  const clearance = heights.slice()
  if (skySpan) {
    const { x, z, dx, dz, length, height } = skySpan
    for (let t = 0; t <= 1; t += step / (length * 2)) {
      stamp(x + dx * t * length, z + dz * t * length, 1.6, (k) => {
        clearance[k] = Math.max(clearance[k], height(t) + 2.4)
      })
    }
  }
  for (let j = 0; j <= grid; j++)
    for (let i = 0; i <= grid; i++) {
      const k = i + j * stride
      // Reserve the canopy of the brush-stamp forest as well as the individual
      // trees. The middle of the watercourse stays open for low passes.
      if (heights[k] > 1.5 && Math.abs(offsetFromRiver(pos(i), pos(j))) > 41) clearance[k] += 7.2
    }
  for (const p of placements) {
    if (p.kind === 'bridge') {
      for (let s = -p.width * 0.5; s <= p.width * 0.5; s += step) {
        stamp(p.x + s * Math.cos(p.yaw), p.z - s * Math.sin(p.yaw), 3, (k) => {
          clearance[k] = Math.max(clearance[k], p.height * 1.29)
        })
      }
      continue
    }
    const r = p.kind === 'house' || p.kind === 'gate' ? 5 : p.kind === 'pagoda' ? p.height * 0.26 : 1.8
    stamp(p.x, p.z, r, (k, x, z) => {
      if (Math.hypot(p.x - x, p.z - z) < r + step) clearance[k] = Math.max(clearance[k], p.y + p.height)
    })
  }
  function floor(x, z) {
    const i = idx(x) + stride * idx(z)
    return Math.max(0, clearance[i], clearance[i + 1], clearance[i + stride], clearance[i + stride + 1])
  }
  // First dilate the obstacles by the camera boom. Then compute an octile
  // clearance envelope: cliffs turn into approach ramps even when the rider
  // swings round sharply and cannot see them down the previous heading.
  const envelope = new Float32Array(count),
    bank = new Float32Array(count)
  const margin = Math.ceil(9.7 / step)
  for (let j = 0; j <= grid; j++)
    for (let i = 0; i <= grid; i++) {
      let v = 0
      const k = j * stride
      for (let x = Math.max(0, i - margin); x <= Math.min(grid, i + margin); x++)
        v = Math.max(v, clearance[k + x])
      bank[k + i] = v
    }
  for (let j = 0; j <= grid; j++)
    for (let i = 0; i <= grid; i++) {
      let v = 0
      for (let z = Math.max(0, j - margin); z <= Math.min(grid, j + margin); z++)
        v = Math.max(v, bank[z * stride + i])
      envelope[j * stride + i] = v
    }
  const falloff = step * 3.35,
    diagonals = falloff * Math.SQRT2
  for (const sign of [1, -1]) {
    for (let j = 1; j <= grid; j++)
      for (let i = 1; i < grid; i++) {
        const n = sign > 0 ? j * stride + i : count - 1 - j * stride - i,
          above = n - sign * stride
        envelope[n] = Math.max(
          envelope[n],
          envelope[n - sign] - falloff,
          envelope[above] - falloff,
          envelope[above + 1] - diagonals,
          envelope[above - 1] - diagonals,
        )
      }
  }
  const safe = (x, z) => {
    const a = idx(x),
      b = idx(z),
      u = (x - pos(a)) / step,
      v = (z - pos(b)) / step,
      k = a + b * stride
    return mix(
      mix(envelope[k], envelope[k + 1], u),
      mix(envelope[k + stride], envelope[k + stride + 1], u),
      v,
    )
  }
  return {
    grid,
    stride,
    step,
    half,
    heights,
    get,
    floor,
    safe,
    placements,
    summits,
    towers,
    towns,
    cascades,
    weeks,
    paths,
    skySpan,
  }
}
