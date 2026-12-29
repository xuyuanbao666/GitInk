import * as T from 'three'
import { course, mix, random, TAU } from './land.js'
import { common } from './pigment.js'

// These details share a single mesh and a single material. Dark river stones,
// pale stair treads and moving reeds hide the transition from bank to water.
export function riverBanks(scene, land, uniforms, world, high) {
  const rng = random(world.seed ^ 39221)
  const rand = (a, b) => mix(a, b, rng())
  const positions = [],
    stains = [],
    faces = []
  const put = (x, y, z, kind, a, b) => {
    positions.push(x, y, z)
    stains.push(kind, a, b)
    return stains.length / 3 - 1
  }
  const quad = (i, j, k, l) => faces.push(i, j, k, i, k, l)
  function stone(x, y, z, r, vertical, stretch, rot) {
    const inside = put(x, y + vertical, z, 0, 0.81, rng())
    const c = Math.cos(rot),
      s = Math.sin(rot)
    const v = rand(0.72, 1.4)
    for (let i = 0; i < 6; i++) {
      const angle = (TAU * i) / 6 + rand(-0.15, 0.15)
      const a = Math.sin(angle) * r * rand(0.91, 1.14),
        b = Math.cos(angle) * stretch * rand(0.86, 1.09)
      const dx = a * c - b * s,
        dz = a * s + b * c
      const f = rand(0.48, 0.84)
      put(
        x + dx * f,
        y + vertical * rand(0.61, 0.97),
        z + dz * f,
        0,
        (0.48 + 0.24 * Math.cos(angle)) * v,
        rng(),
      )
      put(x + dx, y - vertical * 1.2, z + dz, 0, 0.08 + rng() * 0.18, rng())
    }
    for (let i = 0; i < 6; i++) {
      const q = inside + i * 2 + 1,
        j = inside + ((i + 1) % 6) * 2 + 1
      faces.push(inside, q, j)
      quad(q, j, j + 1, q + 1)
    }
  }
  function stairway({ x, z, y, dx, dz, length, width, towerHeight, landing }) {
    const n = Math.ceil(Math.max(6, y / 0.26, length / 0.5))
    const step = length / n
    const slab = (v, w, h, lo, hi, kind, light, span = step) => {
      const k = positions.length / 3
      const p = (r, s, alt, l) => put(x + dx * r + dz * s, alt, z + dz * r - dx * s, kind, l, 0)
      p(v, -w, hi, light)
      p(v, w, hi, light)
      p(v + span, w, hi, light)
      p(v + span, -w, hi, light)
      p(v, -w, lo, 0.1)
      p(v, w, lo, 0.16)
      p(v + span, w, h, 0.17)
      p(v + span, -w, h, 0.13)
      quad(k, k + 1, k + 2, k + 3)
      for (let j = 0; j < 4; j++) {
        const b = k + j,
          c = k + ((j + 1) % 4)
        quad(b, c, c + 4, b + 4)
      }
    }
    slab(-landing, width * 0.51, y - 1, y - 1, y + 0.09, 1, 0.54, landing)
    for (let j = 0; j < n; j++) {
      const t = j / n,
        v = length * t,
        height = mix(y, 0.23, t)
      slab(v, width * 0.51, height - 1.25, height - 1.2, height + 0.1, 1, 0.42 + rng() * 0.23)
    }
    if (towerHeight > 0) {
      const run = 0.068 * towerHeight,
        rise = towerHeight * 0.043 - 0.16
      const steps = Math.ceil(rise / 0.18)
      for (let i = 0; i < steps; i++) {
        slab(
          -landing - run + (i * run) / steps,
          width * 0.51,
          y - 0.44,
          y - 0.44,
          y + 0.1 + rise * (1 - i / steps),
          1,
          0.57,
          run / steps,
        )
      }
      // Vermilion balusters with a gold cap, following the line of the stairs.
      const timber = (side, v, u, h, k, depth, tint, kind) => {
        const a = positions.length / 3
        for (const [t, y] of [
          [v, h],
          [u, k],
        ])
          for (const offset of [-1, 1])
            for (const high of [-1, 1]) {
              const lateral = side * width * 0.458 + offset * depth
              put(
                x + dx * t + dz * lateral,
                y + high * depth,
                z + dz * t - dx * lateral,
                kind,
                tint + high * 0.1,
                0,
              )
            }
        for (const [i, j] of [
          [0, 1],
          [1, 3],
          [3, 2],
          [2, 0],
        ])
          quad(a + i, a + j, a + j + 4, a + i + 4)
        quad(a, a + 1, a + 3, a + 2)
        quad(a + 4, a + 5, a + 7, a + 6)
      }
      const posts = Math.ceil(length / 1.78)
      for (const side of [-1, 1]) {
        for (let i = 0; i <= posts; i++) {
          const v = (i / posts) * length,
            base = mix(y, 0.23, i / posts)
          const pole = (level, span, r, kind) => {
            const a = positions.length / 3,
              t = side * width * 0.458
            for (const j of [-1, 1])
              for (const l of [-1, 1])
                for (const m of [-1, 1]) {
                  const along = v + l * r,
                    lateral = t + m * r
                  put(
                    x + dx * along + dz * lateral,
                    base + level + j * span,
                    z + dz * along - dx * lateral,
                    kind,
                    0.48 + j * 0.19,
                    0,
                  )
                }
            quad(a + 4, a + 5, a + 7, a + 6)
            for (const [i, j] of [
              [0, 1],
              [1, 3],
              [3, 2],
              [2, 0],
            ])
              quad(a + i, a + j, a + j + 4, a + i + 4)
          }
          pole(0.26, 0.59, 0.083, 5)
          pole(0.887, 0.062, 0.12, 6)
        }
        for (const h of [0.38, 0.72]) {
          timber(side, 0, length, y + h, 0.23 + h, 0.047, 0.62, 5)
          timber(side, -landing, 0, y + h, y + h, 0.047, 0.62, 5)
        }
        const depth = 0.085
        const k = positions.length / 3
        for (const j of [-1, 1])
          for (const l of [-1, 1])
            for (const m of [-1, 1]) {
              const along = -landing + l * depth,
                lateral = side * width * 0.458 + m * depth
              put(
                x + dx * along + dz * lateral,
                y + 0.36 + j * 0.51,
                z + dz * along - dx * lateral,
                5,
                0.48 + j * 0.19,
                0,
              )
            }
        quad(k + 4, k + 5, k + 7, k + 6)
        for (const [i, j] of [
          [0, 1],
          [1, 3],
          [3, 2],
          [2, 0],
        ])
          quad(k + i, k + j, k + j + 4, k + i + 4)
      }
    }
    for (let j = 0; j < 2; j++) slab(length + j * step, width * 0.65, -0.46, -0.5, 0.21, 1, 0.52)
    for (const side of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const run = length + rand(-0.85, 1.4),
          cross = side * (width * 0.76 + rng())
        const px = x + dx * run + dz * cross,
          pz = z + dz * run - dx * cross
        stone(
          px,
          Math.max(-0.23, land.get(px, pz)),
          pz,
          rand(0.34, 0.8),
          rand(0.28, 0.86),
          rand(0.45, 0.96),
          rng() * TAU,
        )
      }
  }
  function grass(x, y, z, h) {
    const n = high ? 10 : 6
    for (let k = 0; k < n; k++) {
      const angle = rand(0, TAU),
        r = rand(0.1, 0.71) * h
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const xx = x + r * c,
        zz = z + r * s
      const width = rand(0.047, 0.123) * h,
        length = rand(0.58, 1.32) * h
      const a = put(xx - width * s, y - 0.37, zz + width * c, 2, 0, 0)
      const b = put(xx + width * s, y - 0.37, zz - width * c, 2, 0.05, 0)
      const m = put(xx + c * 0.21 * h, y + 0.46 * length, zz + s * 0.21 * h, 2, 0.58, 0.36)
      const d = put(
        xx + c * 0.21 * h + width * s,
        y + 0.46 * length,
        zz + s * 0.21 * h - width * c,
        2,
        0.44,
        0.36,
      )
      const top = put(xx + c * 0.56 * h, y + length, zz + s * 0.56 * h, 2, rand(0.75, 1), 1)
      quad(a, b, d, m)
      faces.push(m, d, top)
    }
  }
  function summitBridge({ x, z, dx, dz, length, height }) {
    const emit = (t, cross, lift, kind, tone, wind = 0) => {
      const px = x + t * dx * length + cross * dz,
        pz = z + t * dz * length - cross * dx
      return put(px, height(t) + lift, pz, kind, tone, wind)
    }
    const section = (a, b, w, r, h0, h1, kind, light) => {
      const k = positions.length / 3
      for (const t of [a, b])
        for (const sign of [-1, 1])
          for (const y of [h0, h1]) {
            emit(t, w + r * sign, y, kind, light + (y === h1 ? 0.14 : 0))
          }
      for (const [i, j] of [
        [0, 1],
        [1, 3],
        [3, 2],
        [2, 0],
      ])
        quad(k + i, k + j, k + j + 4, k + i + 4)
      quad(k, k + 1, k + 3, k + 2)
      quad(k + 4, k + 5, k + 7, k + 6)
    }
    const n = 84
    for (let i = 0; i < n; i++) {
      section(i / n, (i + 0.97) / n, 0, 1.06, -0.17, 0.0, 5, rand(0.08, 0.32))
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 21; i++) {
        const a = i / 21,
          b = (i + 1) / 21
        section(a, b, s * 0.93, 0.089, -0.33, -0.14, 5, 0.08)
        section(a, b, s * 0.93, 0.038, 0.84, 0.934, 6, 0.27)
        section(a, b, s * 0.93, 0.033, 0.45, 0.53, 5, 0.39)
      }
      for (let i = 0; i <= 21; i++) {
        const t = i / 21
        section(t - 0.0016, t + 0.0016, s * 0.93, 0.085, -0.28, 1.15, 5, 0.44)
        section(t - 0.0023, t + 0.0023, s * 0.93, 0.12, 1.08, 1.205, 6, 0.63)
        if (i % 3) continue
        section(t - 0.0015, t + 0.0015, s * 0.93, 0.08, 1.15, 2.03, 5, 0.42)
        section(t - 0.004, t + 0.004, s * 0.93, 0.21, 1.52, 1.93, 8, 0.63)
        section(t - 0.003, t + 0.003, s * 0.93, 0.184, 1.93, 2, 6, 0.72)
        const k = emit(t, s * 1.06, 1.02, 7, 0.61)
        emit(t + 0.016, s * 1.06, 1.02, 7, 0.61)
        emit(t + 0.022, s * 1.5, -0.88, 7, 0.4, 1)
        emit(t + 0.012, s * 1.49, -1.26, 7, 0.44, 1)
        quad(k, k + 1, k + 2, k + 3)
      }
    }
  }
  if (land.skySpan) summitBridge(land.skySpan)
  function lily(x, z, r, bloom) {
    const y = 0.064 + rng() * 0.04
    const a = put(x, y, z, 3, 0.24, 0)
    const yaw = rng() * TAU
    for (let i = 0; i <= 10; i++) {
      const t = TAU * i * 0.089 + yaw
      const v = put(
        x + Math.cos(t) * r,
        y + rand(0.022, 0.084),
        z + Math.sin(t) * r,
        3,
        rand(0.32, 0.95),
        0,
      )
      if (i) faces.push(a, v - 1, v)
    }
    if (!bloom) return
    for (let j = 0; j < 9; j++) {
      const u = (TAU * j) / 9,
        c = Math.cos(u),
        s = Math.sin(u),
        h = rand(0.27, 0.61)
      const a = put(x, y, z, 4, 0.5, 0)
      const b = put(x + c * 0.124 - s * 0.06, y + 0.17, z + s * 0.124 + c * 0.06, 4, 0.2, 0.42)
      const d = put(x + c * 0.124 + s * 0.06, y + 0.17, z + s * 0.124 - c * 0.06, 4, 0.2, 0.42)
      const top = put(x + c * 0.152, y + h, z + s * 0.152, 4, 0.91, 1)
      quad(a, b, top, d)
    }
  }
  for (const path of land.paths) stairway(path)
  const total = high ? 240 : 132
  for (let j = 0; j < total; j++) {
    const a = (TAU * (j + rng())) / total,
      side = rng() < 0.5 ? 1 : -1,
      dx = side * Math.cos(a),
      dz = -side * Math.sin(a)
    const [x, z] = course(a)
    let near = 8
    while (near < 56 && land.get(x + near * dx, z + near * dz) < 0) near += 0.75
    if (near >= 54) continue
    const xx = x + near * dx,
      zz = z + near * dz
    if (land.paths.some((p) => Math.hypot(p.x + p.dx * p.length - xx, p.z + p.dz * p.length - zz) < 4.5))
      continue
    const run = high ? 8 : 4
    const size = rand(0.32, 1.14)
    for (let k = 0; k < run; k++) {
      const x0 = xx + rand(-4, 4),
        z0 = zz + rand(-4, 4),
        y = land.get(x0, z0)
      if (y > 3.9 || y < -2.6) continue
      const r = size * rand(0.55, 1.39)
      if (k < run * 0.5)
        stone(x0, Math.max(y, -0.2), z0, r, r * rand(0.41, 1.14), r * rand(0.71, 1.84), a + rng() * 0.46)
      else if (y > -0.16) grass(x0, y, z0, rand(0.47, 1.34))
    }
    if (j % 3 === 0) {
      for (let k = 0; k < run * 2; k++) {
        const u = rand(-2.5, 2.5),
          v = rand(1.5, 7)
        const px = xx - dx * v + dz * u,
          pz = zz - dz * v - dx * u
        if (land.get(px, pz) < -0.45) lily(px, pz, rand(0.16, 0.57), rng() < 0.25)
      }
    }
  }

  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('ink', new T.Float32BufferAttribute(stains, 3))
  g.setIndex(faces)
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader:
      common +
      `
      attribute vec3 ink;
      varying vec3 vColor;
      varying float level;
      void main(){
        vec3 pos=position;
        vec3 color=mix(pdeep,phaze,.046+.49*ink.y+.06*ink.z);
        float snow=smoothstep(.35,.65,ink.y);
        if(ink.x==8.){
          color=vec3(1.,.29,.062)*(1.-.2*uDay);
          snow=0.;
        }else if(ink.x==7.){
          color=vec3(.84,.13,.044)*mix(.52,1.,uDay);
          pos.x+=ink.z*.81*sin(uClock*2.7+position.x);
          pos.z+=ink.z*.54*cos(uClock*3.5+position.z*.74);
          snow=0.;
        }else if(ink.x==1.){
          color=mix(pbark,pcloud,.086+.68*ink.y);
        }else if(ink.x==2.){
          color=mix(pbark,pmoss,.45+.53*ink.y);
          pos.x+=.13*ink.z*sin(pos.x+uClock*1.7);
        }else if(ink.x==5.){
          color=mix(vec3(.16,.075,.043),vec3(.76,.27,.114),ink.y)*mix(.48,1.,uDay);
        }else if(ink.x==6.){
          color=pgold*(.57+ink.y);
        }else if(ink.x>2.5){
          float fall=smoothstep(1.1,2.85,uSeason);
          pos.y-=.94*fall;
          pos.x+=.06*ink.z*sin(pos.z+uClock*1.2);
          color=mix(pbark,pmoss,.13+.67*ink.y);
          if(ink.x==4.)color=mix(vec3(.98,.39,.51),vec3(1.,.83,.81),ink.y)*mix(.31,1.,uDay);
        }
        color=mix(color,pcloud,uSnow*snow*.88);
        float d=distance(cameraPosition,pos);
        vColor=washout(color,pos,d);
        level=pos.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }
    `,
    fragmentShader:
      common +
      `
      varying vec3 vColor;
      varying float level;
      void main(){
        if(level<.0)discard;
        gl_FragColor=vec4(vColor+grain()*.025,1.);
      }
    `,
  })
  scene.add(new T.Mesh(g, mat))
}
