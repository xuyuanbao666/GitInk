import * as T from 'three'
import { cap, course, mix, random, TAU } from './land.js'
import { common } from './pigment.js'

function geometry(values, uv, indices) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(values, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}

// The white silk is an actual ribbon over the carved rock, split into two drops
// and a pool. The longitudinal coordinate measures arc length, not world y.
export function waterfalls(scene, land, uniforms, high) {
  const positions = [],
    uv = [],
    indices = [],
    spray = [],
    reeds = []
  const rng = random(871)
  for (const { a, side, width, end, top } of land.cascades) {
    const c = Math.cos(a),
      s = Math.sin(a)
    const [mx, mz] = course(a)
    const along = high ? 54 : 28,
      across = high ? 10 : 6
    let yLast = 0,
      length = 0
    for (let i = 0; i <= along; i++) {
      const t = i / along,
        d = mix(top, end, t) * side
      const x = mx + c * d,
        z = mz - s * d
      const y0 = land.get(x, z)
      if (i > 0) length += Math.hypot((top - end) / along, y0 - yLast)
      yLast = y0
      const wing = width * (0.75 + t * 0.54 + 0.08 * Math.sin(28 * t))
      const yBias = 0.32 + Math.min(2.45, Math.abs(y0 - land.get(x + c * side, z - s * side)) * 1.02)
      for (let j = 0; j <= across; j++) {
        const u = j / across,
          w = (2 * u - 1) * wing
        const xx = x + s * w,
          zz = z + c * w
        const yy = land.get(xx, zz) + yBias * (1 - 0.11 * Math.abs(w / wing))
        const k = positions.length / 3
        positions.push(xx, Math.max(0.06, yy), zz)
        uv.push(u, length * 0.04)
        reeds.push(t)
        if (i > 0 && j > 0) indices.push(k, k - 1, k - across - 2, k, k - across - 2, k - across - 1)
      }
    }
    for (const location of [0.102, 0.346, 0.469, 0.544, 0.869]) {
      const d = (end + (top - end) * location) * side
      const x = mx + c * d,
        z = mz - s * d,
        y = land.get(x, z)
      for (let i = 0; i < (high ? 145 : 66); i++) {
        const lateral = (rng() - 0.5) * width * 2.9
        spray.push(
          x + s * lateral,
          y + 0.35 + rng() * 0.85,
          z + c * lateral,
          rng(),
          rng() * width,
          Math.atan2(-c * side, s * side) + 1.1 * (rng() - 0.5),
        )
      }
    }
  }
  const geo = geometry(positions, uv, indices)
  geo.setAttribute('station', new T.Float32BufferAttribute(reeds, 1))
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
      varying vec3 wp;
      varying vec3 channel;
      attribute float station;
      void main(){
        wp=position;
        channel=vec3(uv,station);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }
    `,
    fragmentShader:
      common +
      `
      varying vec3 wp, channel;
      void main(){
        vec2 uv=channel.xy;
        float t=channel.z;
        float w=abs(uv.x-.5)*2.;
        float d=distance(cameraPosition,wp);
        vec4 silk=texture2D(uBrush,uv*vec2(.88,.22)+vec2(.0,-.093)*uClock);
        vec4 sheet=texture2D(uBrush,uv*vec2(.33,.78)+vec2(.0,-.47)*uClock);
        float a=1.-smoothstep(.56,.96,w+.42*(silk.r-.5)+.17*(sheet.g-.6));
        float drop=smoothstep(.01,.13,t)*(1.-smoothstep(.89,1.,t));
        float tint=smoothstep(.25,.62,silk.g*.55+silk.a*.32+sheet.r*.24);
        vec3 hue=mix(mix(pjade,phaze,.69),pcloud,tint);
        float cover=drop*a*(.23+.77*tint);
        vec3 color=washout(hue,wp,d*.67);
        gl_FragColor=vec4(color,cover);
      }
    `,
  })
  const falls = new T.Mesh(geo, mat)
  falls.renderOrder = 1
  scene.add(falls)
  // Points use a compact, non-instanced stream; no per-frame JS rain buffers.
  const buffer = new T.InterleavedBuffer(new Float32Array(spray), 6)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0))
  g.setAttribute('variant', new T.InterleavedBufferAttribute(buffer, 3, 3))
  const fog = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        common +
        `
      attribute vec3 variant;
      varying float strength;
      void main(){
        float t=fract(uClock*.78+variant.x);
        vec3 p=position;
        p.y+=t*(1.-t)*3.4*variant.y;
        p.xz+=vec2(sin(variant.z),cos(variant.z))*t*variant.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        strength=t*(1.-t);
        gl_PointSize=clamp(uPixel*2070.*(.3+.9*variant.x)/gl_Position.w,1.,137.);
      }
    `,
      fragmentShader:
        common +
        `
      varying float strength;
      void main(){
        float a=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(pcloud,a*strength*.57);
      }
    `,
    }),
  )
  fog.renderOrder = 2
  scene.add(fog)
}

// Staggered billows create layered parallax. These live at fixed altitudes
// within each canyon rather than moving as a full-screen translucent overlay.
export function mountainMist(scene, uniforms, world, high) {
  const points = [],
    tags = [],
    uv = [],
    indices = []
  const rng = random(world.seed ^ 0xbedaf)
  const count = high ? 264 : 114
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU,
      close = i < count * 0.43
    const off = (rng() < 0.5 ? -1 : 1) * (close ? 15 + rng() * 53 : 59 + rng() * 145)
    const [x, z] = course(a, off)
    const y = close ? 2 + rng() ** 2 * 27 : 20 + rng() ** 1.5 * 91
    const w = close ? 62 + rng() * 89 : 105 + rng() * 156
    const h = close ? 13 + rng() * 21 : 20 + rng() * 34
    const phase = rng() * TAU
    for (let j = 0; j < 4; j++) {
      points.push(x, y, z)
      uv.push(j % 2, j >> 1)
      tags.push(w, h, phase)
    }
    const k = i * 4
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  const g = geometry(points, uv, indices)
  g.setAttribute('puff', new T.Float32BufferAttribute(tags, 3))
  const clouds = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        common +
        `
      attribute vec3 puff;
      varying vec2 vUv;
      varying vec3 vCloud;
      void main(){
        vUv=uv;
        vec3 side=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
        vec3 centre=position+vec3(10.*sin(uClock*.054+puff.z),.65*sin(uClock*.134+puff.z),3.*cos(uClock*.105+puff.z));
        vec3 pos=centre+side*(uv.x-.5)*puff.x+vec3(.0,(uv.y-.5)*puff.y,.0);
        vCloud=vec3(puff.z,distance(centre,cameraPosition),centre.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }
    `,
      fragmentShader:
        common +
        `
      varying vec2 vUv;
      varying vec3 vCloud;
      void main(){
        float d=vCloud.y;
        float fade=smoothstep(24.,105.,d)*(1.-smoothstep(340.,730.,d));
        vec2 uv=vUv-.5;
        uv.y+=.063*sin(uv.x*9.+vCloud.x);
        float rim=pow(1.-smoothstep(.0,.50,length(uv)),1.5);
        vec2 moving=uv*vec2(1.,.59)+vCloud.x;
        vec4 n=texture2D(uBrush,moving+vec2(.007,.0)*uClock);
        float fold = texture2D(uBrush,uv*vec2(.51,.85)-vCloud.x-vec2(.012,.0)*uClock).a;
        float density=smoothstep(.32,.76,n.r*.5+fold*.5+rim*.064);
        vec3 fog=mix(phaze,pcloud,.41+.38*density);
        float alpha=rim*density*fade*(.29+.16*uDay);
        gl_FragColor=vec4(fog,alpha);
      }
    `,
    }),
  )
  clouds.renderOrder = 4
  scene.add(clouds)
  const carpet = new T.Mesh(
    new T.PlaneGeometry(1320, 1320).rotateX(-Math.PI * 0.5),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec3 wp;
      void main(){
        wp=position+vec3(.0,38.,.0);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }
    `,
      fragmentShader:
        common +
        `
      varying vec3 wp;
      void main(){
        vec2 uv=wp.xz*.00204+vec2(.0014,.0008)*uClock;
        vec4 a=texture2D(uBrush,uv);
        vec4 b=texture2D(uBrush,uv*3.13+vec2(-.0037,.00127)*uClock+a.ra*.077);
        float density=smoothstep(.29,.62,.69*a.a+.31*b.r);
        float d=distance(cameraPosition,wp);
        float fade=smoothstep(56.,137.,cameraPosition.y)*smoothstep(41.,128.,d);
        float rim=1.-smoothstep(485.,657.,length(wp.xz));
        vec3 haze=mix(phaze,pcloud,smoothstep(.3,.7,b.a));
        gl_FragColor=vec4(haze,density*fade*rim*.36);
      }
    `,
    }),
  )
  carpet.renderOrder = 3
  carpet.layers.set(1)
  scene.add(carpet)
  return {
    update: (camera) => {
      carpet.visible = camera.position.y > 56
    },
  }
}

function windowLights(land) {
  const points = []
  if (land.skySpan) {
    const { x, z, dx, dz, length, height } = land.skySpan
    for (let i = 0; i <= 7; i++)
      points.push(x + (dx * length * i) / 7, height(i / 7) + 1.9, z + (dz * length * i) / 7, 6.8, 0.63)
  }
  for (const item of land.placements) {
    const { x, y, z, yaw, height, kind } = item
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const point = (px, py, pz, size, power) => {
      points.push(x + px * c + pz * s, y + py, z - px * s + pz * c, size, power)
    }
    if (kind === 'pagoda') {
      const q = height / 25.78
      let top = 1.36
      for (let l = 0; l < 5; l++) {
        const r = 3.16 - 0.296 * l,
          h = 4.62 - 0.31 * l
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8
          point(
            q * r * 1.14 * Math.cos(a),
            q * (top + 0.34 * h),
            q * r * 1.14 * Math.sin(a),
            height * 0.264,
            0.23,
          )
        }
        top += h
      }
    } else if (kind === 'house') {
      const q = height / 5.962
      for (let side of [-1, 1])
        for (let end of [-1, 1]) point(q * side * 2.56, q * 2.46, q * end * 3.51, q * 5.5, 0.49)
    } else if (kind === 'gate') {
      for (let side of [-1, 1]) point(side * 0.18 * height, 0.58 * height, 0, height * 0.89, 0.44)
    } else if (kind === 'bridge') {
      for (let side of [-1, 1])
        for (let j = 0; j < 5; j++) {
          const t = j / 4
          point(
            (t - 0.5) * item.width,
            (Math.sin(t * Math.PI) * 0.9 + 0.19) * height,
            side * 0.4 * height,
            5.4,
            0.71,
          )
        }
    } else if (kind === 'boat') point(0, 0.71 * height, -0.048 * height, 4.9, 0.83)
  }
  return points
}

// Lanterns and tiled windows use a single additive draw call for their halos.
// A release in a public repository also sends a sky lantern above the valley.
export function lanterns(scene, land, uniforms, world) {
  const halo = windowLights(land)
  const rng = random(world.seed ^ 0xe9cb0)
  const positions = [],
    sizes = []
  for (let j = 0; j < halo.length; j += 5) {
    positions.push(halo[j], halo[j + 1], halo[j + 2])
    sizes.push(halo[j + 3], halo[j + 4], 0)
  }
  const n = Math.min(156, world.knownReleases ?? world.releases ?? 0)
  for (let i = 0; i < n; i++) {
    const a = TAU * ((i * 0.618) % 1) + 0.29
    const [x, z] = course(a, (rng() - 0.5) * 34)
    positions.push(x, 10 + land.floor(x, z) + rng() * 56, z)
    sizes.push(5 + rng() * 4, 0.84, 0.13 + rng() * 0.77)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('light', new T.Float32BufferAttribute(sizes, 3))
  const mat = new T.ShaderMaterial({
    uniforms,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    vertexShader:
      common +
      `
      attribute vec3 light;
      varying float power, lantern;
      void main(){
        vec3 pos=position;
        float drift=light.z;
        if(drift>.05){
          pos.x+=4.*sin(uClock*.2+pos.y);
          pos.y+=7.*sin(uClock*drift*.14+pos.z);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        float d=length(cameraPosition-pos);
        float flicker=.93+.07*sin(uClock*3.5+pos.z*.06);
        power=light.y*flicker*(1.-smoothstep(125.,270.,d))*smoothstep(2.,12.,d);
        power*=1.-uDay*(drift>.05?.97:.96);
        if(drift>.05)power*=smoothstep(.08,.14,length(normalize(pos-cameraPosition)-uSun));
        lantern=drift;
        gl_PointSize=clamp(uPixel*850.*light.x/max(.1,gl_Position.w),1.,185.);
      }
    `,
    fragmentShader: `
      varying float power, lantern;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float halo=pow(1.-smoothstep(.0,.5,length(p)),3.);
        float core=0.;
        if(lantern>.05){
          float d=max(abs(p.y)*.72,abs(p.x)*(1.+p.y*2.));
          core=(1.-smoothstep(.036,.049,d));
        }
        vec3 light=vec3(1.,.34,.068)*halo+vec3(.4,.22,.095)*core;
        gl_FragColor=vec4(light,power);
      }
    `,
  })
  const glows = new T.Points(g, mat)
  glows.renderOrder = 5
  scene.add(glows)
}
