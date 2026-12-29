import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Mesh,
  ShaderMaterial,
} from 'three'
import { random } from '../land.js'
import { Brush, clamp, TAU, tint, wash } from './brush.js'

const { sin, cos, abs, floor, ceil } = Math

// The contact patch reuses the terrain's grid and diagonal. Even on a steep
// bank, no part of the shadow can float above the ground or cross the water.
function shadows(land, placements, uniforms, high) {
  const { grid, step, half, stride, heights } = land
  const positions = [],
    uvs = [],
    indices = []
  for (const p of placements) {
    const tree = p.kind === 'pine' || p.kind === 'maple'
    const house = p.kind === 'house'
    if (!tree && !house && p.kind !== 'pagoda') continue
    if (tree && !high && p.height < 6) continue
    const h = p.height
    const w = tree ? 0.143 * h + 0.284 : house ? 0.837 * h + 1.36 : 0.18 * h + 1.99
    const d = house ? 0.552 * h + 1.43 : w
    const radius = house ? Math.hypot(w, d) : w
    const c = cos(p.yaw),
      s = sin(p.yaw)
    const x0 = Math.max(0, floor((p.x + half - radius) / step)),
      x1 = Math.min(grid, ceil((p.x + half + radius) / step))
    const z0 = Math.max(0, floor((p.z + half - radius) / step)),
      z1 = Math.min(grid, ceil((p.z + half + radius) / step))
    const row = x1 - x0 + 1
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const x = i * step - half,
          z = j * step - half
        const a = x - p.x,
          b = z - p.z
        const k = positions.length / 3
        positions.push(x, heights[j * stride + i], z)
        uvs.push(
          (c * a - s * b) / w,
          (s * a + c * b) / d,
          tree ? 0 : house ? 2 : 1,
          p.y + (tree ? 0.33 : 0.08),
        )
        if (i < x1 && j < z1) indices.push(k, k + row, k + 1, k + 1, k + row, k + row + 1)
      }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('ink', new Float32BufferAttribute(uvs, 4))
  geometry.setIndex(indices)
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 ink;
      varying vec4 vLocal;
      varying float vFade;
      void main() {
        vLocal=vec4(ink.xyz,position.y-ink.w);
        vFade=(1.-smoothstep(55.,179.,distance(cameraPosition,position)))*smoothstep(0.,.29,position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uSnow;
      varying vec4 vLocal;
      varying float vFade;
      void main() {
        float r=vLocal.z<1.5 ? length(vLocal.xy) : max(abs(vLocal.x),abs(vLocal.y));
        float edge=vLocal.z<.5 ? .087 : .615;
        float contact=(1.-smoothstep(edge,1.,r))*(1.-smoothstep(.72,1.61,abs(vLocal.w)));
        vec3 shade=mix(vec3(.022,.078,.067),vec3(.15,.24,.31),uSnow);
        gl_FragColor=vec4(shade,contact*vFade*.58);
      }
    `,
  })
  material.forceSinglePass = true
  const mesh = new Mesh(geometry, material)
  mesh.name = 'Contact ink'
  return mesh
}

// Small banks of moss, scholar rocks, flowers and grasses ground the architecture.
// All heights are sampled after grading the house pads and cutting paths.
export function courtyards(root, land, placements, uniforms, paint, leaves, high) {
  const stone = new Brush(),
    shrub = new Brush()
  const rand = random(0x7637)
  const range = (a, b) => a + (b - a) * rand()
  const ground = (x, z) => land.get(x, z)

  function besidePath(x, z, margin) {
    return land.paths.some((p) => {
      const dx = x - p.x,
        dz = z - p.z
      const u = dx * p.dx + dz * p.dz
      return u > -1.2 && u < p.length + 1 && abs(dx * p.dz - dz * p.dx) < p.width * 0.5 + margin
    })
  }

  function rock(x, y, z, w) {
    const yaw = rand() * TAU,
      count = high ? 7 : 5
    const h = w * range(0.46, 1.42),
      radius = w * range(0.53, 1.08)
    const base = wash(0x223b43, 0x486262, rand())
    const top = stone.vertex([x, y + h, z], tint(0x80917a, range(0.76, 1.16)), [3, 1, 0])
    const cap = [],
      foot = []
    for (let j = 0; j < count; j++) {
      const a = yaw + (TAU * (j + range(-0.12, 0.12))) / count
      const u = w * sin(a),
        v = radius * cos(a)
      const light = clamp(0.68 - 0.25 * sin(a) + range(-0.24, 0.21))
      const scale = range(0.39, 0.88)
      const t = y + h * range(0.47, 0.99)
      const moss = wash(base, 0x839157, light * range(0.14, 0.76))
      cap.push(stone.vertex([x + u * scale, t, z + v * scale], tint(moss, 0.46 + light), [3, light, 0]))
      foot.push(
        stone.vertex(
          [x + u, clamp(ground(x + u, z + v), y - h * 0.82, y) - 0.23, z + v],
          tint(base, 0.43),
        ),
      )
    }
    for (let i = 0; i < count; i++) {
      const n = (i + 1) % count
      stone.indices.push(top, cap[n], cap[i], cap[i], cap[n], foot[i], cap[n], foot[n], foot[i])
    }
  }

  function patch(x, y, z, w, flower = false) {
    const n = high ? 4 : 2
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n,
        h = w * range(0.47, 0.91)
      const cx = x + w * cos(a) * 0.463,
        cz = z + w * sin(a) * 0.442
      const base = ground(cx, cz)
      if (base < 0.097 || abs(base - y) > 1.06) continue
      const pos = [cx, base + h * 0.26, cz]
      const ids = [],
        u = rand() < 0.5 ? 0.25 : 0.75
      const kind = flower && i === 0 ? 4 : 3
      const f = kind === 4 ? 0.5 : 0
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        ids.push(
          shrub.vertex(
            pos,
            [w * dx, h * dy, 0.82 + 0.28 * dy],
            [kind, u + 0.245 * dx, 0.25 + f - 0.245 * dy],
          ),
        )
      }
      const [p, q, r, s] = ids
      shrub.indices.push(p, q, r, q, s, r)
    }
  }

  function tuft(x, y, z, size, bloom) {
    const count = bloom ? 11 : 6
    for (let j = 0; j < count; j++) {
      const a = j * 2.317,
        dx = cos(a),
        dz = sin(a)
      const h = size * range(0.51, 1.15),
        w = size * 0.065
      const low = [x + 0.074 * dx, y - 0.14, z + 0.074 * dz]
      const peak = [x + 0.51 * dx * h, y + h, z + 0.53 * dz * h]
      const shade = wash(0x5e793d, 0x9f9a52, rand())
      const a0 = stone.vertex([low[0] - w * dz, low[1], low[2] - w * dx], tint(shade, 0.36))
      const a1 = stone.vertex([low[0] + w * dz, low[1], low[2] + w * dx], tint(shade, 0.44))
      stone.indices.push(a0, a1, stone.vertex(peak, tint(shade, 1.15), [3, 0.58, 0]))
      if (bloom && j % 3 === 1) {
        const [px, py, pz] = peak
        for (let k = 0; k < 5; k++) {
          const c = cos((k * TAU) / 5),
            s = sin((k * TAU) / 5)
          stone.tri(
            peak,
            [px + w * (c * 2 - s), py + w, pz + w * (s * 2 + c)],
            [px + w * (c * 2 + s), py + w * 0.7, pz + w * (s * 2 - c)],
            k % 2 ? 0xffb651 : 0xff6f54,
            [3, 0.88, 0],
          )
        }
      }
    }
  }

  for (const object of placements) {
    const { x, z, height: h, kind, yaw } = object
    const tower = kind === 'pagoda',
      house = kind === 'house'
    const tree = kind === 'pine' || kind === 'maple'
    if (!tower && !house && !tree) continue
    if (tree && (h < 3.78 || rand() > (high ? 0.748 : 0.39))) continue
    const c = cos(yaw),
      s = sin(yaw)
    const count = tree ? 1 : tower ? (high ? 27 : 15) : high ? 12 : 7
    for (let j = 0; j < count; j++) {
      const a = ((j + rand()) * TAU) / count
      let u = sin(a),
        v = cos(a)
      if (house) {
        const r = Math.max(abs(u), abs(v))
        const margin = range(0.36, 1.51)
        u = ((h * 0.838 + margin) * u) / r
        v = ((h * 0.558 + margin) * v) / r
      } else {
        const radius = tree ? range(0.063, 0.58) : h * 0.172 + range(0.12, j % 3 === 0 ? 4.38 : 1.35)
        u *= radius
        v *= radius
      }
      const px = x + u * c + v * s,
        pz = z + v * c - u * s
      const y = ground(px, pz)
      if (y < 0.15 || (!tree && abs(y - object.y) > 4.33) || besidePath(px, pz, 1.13)) continue
      const size = tree ? range(0.29, 0.672) : range(0.41, 0.958)
      // Keep low plants on the actual ledge, not halfway down a sheer cliff.
      const slope = Math.max(
        abs(ground(px + size, pz) - ground(px - size, pz)),
        abs(ground(px, pz + size) - ground(px, pz - size)),
      )
      if (slope > size * 3.12) continue
      if (rand() < 0.56) rock(px, y, pz, size)
      patch(px, y, pz, size * range(0.83, 1.43), !tree && rand() < 0.39)
      if (high && rand() < 0.69) tuft(px, y, pz, size * 1.11, !tree && rand() < 0.52)
    }
  }
  for (const [brush, material, name] of [
    [stone, paint, 'Garden rocks'],
    [shrub, leaves, 'Hedge foliage'],
  ]) {
    if (!brush.indices.length) continue
    const mesh = new InstancedMesh(brush.build(), material, 1)
    mesh.name = name
    root.add(mesh)
  }
  const contact = shadows(land, placements, uniforms, high)
  root.add(contact)
  return contact.material
}
