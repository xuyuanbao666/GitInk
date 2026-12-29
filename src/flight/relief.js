import * as T from 'three'
import {
  cap,
  course,
  noiseTable,
  offsetFromRiver,
  random,
  smooth,
  SPAN,
  TAU,
  turn,
  angleOf,
} from './land.js'
import { common, positionVertex } from './pigment.js'

function paintRocks() {
  return (
    common +
    `
    varying vec3 wp;
    varying vec3 rel;
    varying vec2 shadow;
    void main(){
      if (uMirror>.5 && wp.y<-.02) discard;
      vec3 V=cameraPosition-wp;
      float d=length(V);
      V/=max(.01,d);
      vec3 N=normalize(rel);
      float h=wp.y;
      vec2 flow=wp.xz*.012+vec2(.00082,-.0004)*h;
      vec4 strata=texture2D(uBrush,flow);
      vec4 stroke=texture2D(uBrush,flow*vec2(2.6,3.1)+vec2(.0021,.0012)*h+strata.rg*.011);
      vec4 fleck=texture2D(uBrush,flow*2.+vec2(.001,.055)*h);
      vec3 L=normalize(uSun+vec3(-.47,.56,.1));
      float facet=dot(N,L);
      float sun=smoothstep(-.41,.87,facet+(strata.a-.52)*.6)*(1.-.52*shadow.x);
      float meadow=smoothstep(.44,.93,N.y+(strata.r-.5)*.6+(fleck.g-.5)*.19);
      float occl=(strata.r-.5)*.77+(stroke.r-.47)*.71;
      float fold=stroke.b*.66+strata.b*.34;
      float broken=smoothstep(.52,.78,fold);
      float dry=smoothstep(.43,.66,stroke.g);
      float slope=1.-meadow;
      float terrace=(strata.a-.5)*1.8+(strata.g-.5)*.25;
      float sediment=pow(abs(sin(h*.34+terrace*5.+wp.z*.015)),10.);
      float crack=1.-smoothstep(.006,.039,abs(strata.a-.59+.097*(stroke.r-.5)+.035*(fleck.b-.5)));
      float moss = smoothstep(.46,.68,strata.r-.055*(stroke.g-.5)+.45*meadow);
      vec3 rock=mix(pdeep,pjade,sat(.25+sun*.64+occl-.35*broken+.12*dry));
      vec3 leaf=mix(pbark,pmoss,sat(.1+sun*.68+occl*.9+dry*.12));
      vec3 color=mix(rock,leaf,meadow*(.65+.35*moss));
      color=mix(color,pdeep,(.12*sediment+.25*broken+.15*crack)*slope);
      color=mix(color,pgold,sun*(.12+.12*dry)*smoothstep(.61,.71,stroke.r));
      float lightEdge=pow(1.-sat(abs(dot(N,V))),4.)*(.6+.4*sun);
      color=mix(color,pgold,.39*lightEdge*(.52+.48*dry));
      float vein=1.-smoothstep(.0,.033,abs(fold-.255));
      color=mix(color,pgold,vein*(.14+sun*.15)*slope);
      vec4 fibers=texture2D(uBrush,wp.xz*.133+vec2(.0078,.0022)*h+strata.aa*.04);
      vec4 slate=texture2D(uBrush,vec2(.022*wp.x-.031*wp.z,.011*wp.y)+strata.ra*.058);
      float lip=smoothstep(.49,.73,slate.a+slate.b*.17);
      color=mix(color,pjade,lip*slope*(.13+.28*(1.-sun)));
      color=mix(color,pmoss,slope*.23*dry*smoothstep(.56,.69,slate.r));
      float bristle = smoothstep(.54,.74,fibers.r+.05*fibers.b);
      color=mix(color,pdeep,slope*bristle*.42);
      color=mix(color,pgold,slope*dry*sun*.24*smoothstep(.57,.76,fibers.r));
      float snow=uSnow*smoothstep(.18,.69,N.y*.84+strata.r*.46+stroke.g*.18-.25+min(.14,h*.001));
      color=mix(color,mix(phaze,pcloud,sun*.82+dry*.18),snow);
      color=mix(color,pgold,.44*(1.-smoothstep(.0,1.28,h))*(.48+.52*dry));
      color*=.88+.12*smoothstep(-1.,18.,h);
      color=mix(color,pdeep*.6,sat(shadow.y*.85+.16*shadow.x));
      float haze = smoothstep(70.,350.,d)*pow(1.-sat(abs(h-17.)*.028),1.7);
      color=mix(color,phaze,haze*(.4+.3*strata.r));
      color=washout(color,wp,d);
      float glow=pow(max(.0,dot(-V,uSun)),22.);
      color=mix(color,pbright,(.06+.2*uDusk)*glow*smoothstep(40.,320.,d));
      color+=grain()*.025;
      gl_FragColor=vec4(color,1.);
    }
  `
  )
}

function hillsideLight(land) {
  const { grid, stride, step, heights, half } = land
  const shadow = new Float32Array(heights.length * 2)
  for (let j = 0; j <= grid; j++)
    for (let i = 0; i <= grid; i++) {
      const k = i + j * stride,
        h = heights[k]
      let cover = 0,
        occlusion = 0
      for (const gap of [1, 2, 4, 7, 12, 20, 37, 59]) {
        const x = Math.max(0, i - Math.round(gap * 0.59)),
          z = Math.max(0, j - gap)
        const height = heights[x + z * stride]
        cover = Math.max(cover, (height - h) / (gap * step * 1.17) - 0.43)
      }
      for (const gap of [2, 5]) {
        const ridge =
          heights[Math.max(0, i - gap) + j * stride] +
          heights[Math.min(grid, i + gap) + j * stride] +
          heights[i + Math.max(0, j - gap) * stride] +
          heights[i + Math.min(grid, j + gap) * stride]
        occlusion += Math.max(0, (ridge - 4 * h) / (4 * step * gap)) * 0.37
      }
      shadow[k * 2] = Math.min(1, cover * 1.4)
      shadow[k * 2 + 1] = Math.min(0.7, occlusion)
    }
  for (const p of land.placements) {
    if (p.kind === 'boat' || p.kind === 'bridge') continue
    const r = p.kind === 'house' ? 5.1 : p.kind === 'pagoda' ? 5.6 : p.height * 0.39
    const size = Math.ceil((r * 2 + p.height * 0.46) / step)
    const ix = Math.round((p.x + half) / step),
      iz = Math.round((p.z + half) / step)
    for (let z = iz - size; z <= iz + size; z++)
      for (let x = ix - size; x <= ix + size; x++) {
        const a = x * step - half - p.x,
          b = z * step - half - p.z
        const side = (a * 0.86 - b * 0.51) / r,
          depth = (a * 0.51 + b * 0.86) / r
        const shade =
          0.72 * Math.exp(-side * side * 1.54 - depth * depth * 0.92) +
          0.36 * Math.exp(-side * side * 2.23 - (depth - 1.3) ** 2 * 0.32)
        const n = (z * stride + x) * 2 + 1
        shadow[n] = Math.max(shadow[n], Math.min(1, shade))
      }
  }
  return shadow
}

export function terrain(scene, land, uniforms) {
  const { grid, stride, heights: h, step, half } = land
  const shadows = hillsideLight(land)
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec2 shade;
      varying vec3 wp; varying vec3 rel; varying vec2 shadow;
      void main(){
        wp=position; rel=normal; shadow=shade;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: paintRocks(),
  })
  // Eight tiles per side let a phone discard slopes outside its narrow view.
  const tile = grid / 8,
    side = tile + 1,
    n = side * side,
    triangles = []
  for (let j = 0; j < tile; j++)
    for (let i = 0; i < tile; i++) {
      const a = j * side + i
      triangles.push(a, a + side, a + 1, a + 1, a + side, a + side + 1)
    }
  const indices = new T.Uint16BufferAttribute(triangles, 1)
  for (let b = 0; b < grid; b += tile)
    for (let a = 0; a < grid; a += tile) {
      const g = new T.BufferGeometry(),
        vertices = new Float32Array(n * 3),
        normals = new Float32Array(n * 3)
      const shade = new Float32Array(n * 2)
      let p = 0,
        q = 0
      for (let j = b; j <= b + tile; j++)
        for (let i = a; i <= a + tile; i++) {
          const k = i + j * stride
          vertices[p] = i * step - half
          vertices[p + 1] = h[k]
          vertices[p + 2] = j * step - half
          shade[q++] = shadows[k * 2]
          shade[q++] = shadows[k * 2 + 1]
          const dx = h[k - +(i > 0)] - h[k + +(i < grid)],
            dz = h[k - stride * (j > 0)] - h[k + stride * (j < grid)]
          const inv = 1 / Math.hypot(dx, 2 * step, dz)
          normals[p] = dx * inv
          normals[p + 1] = 2 * step * inv
          normals[p + 2] = dz * inv
          p += 3
        }
      g.setAttribute('position', new T.BufferAttribute(vertices, 3))
      g.setAttribute('normal', new T.BufferAttribute(normals, 3))
      g.setAttribute('shade', new T.BufferAttribute(shade, 2))
      g.setIndex(indices)
      g.computeBoundingSphere()
      scene.add(new T.Mesh(g, material))
    }
}

function groveAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 192
  const ctx = canvas.getContext('2d'),
    rng = random(339)
  // Two brush stamps with broken branch tips, left pine and right deciduous.
  for (let t = 0; t < 2; t++) {
    const cx = 96 + t * 192
    ctx.strokeStyle = '#333'
    ctx.fillStyle = '#333'
    ctx.beginPath()
    ctx.moveTo(cx - 3.8, 192)
    ctx.lineTo(cx + 4, 192)
    ctx.lineTo(cx + 1, 16)
    ctx.fill()
    for (let i = 0; i < 18; i++) {
      const u = i / 18,
        bx = cx + 2 - 1.5 * u,
        by = (t ? 24 : 7) + u * (t ? 83 : 138)
      const span = (7 + 49 * (t ? Math.sin(Math.PI * (u + 0.08)) : u)) * (0.71 + rng() * 0.52)
      const dir = i % 2 ? 1 : -1
      const x = bx + dir * span,
        y = by + (t ? -1 : 16) * u
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.moveTo(bx, by + 11)
      ctx.lineTo(x, y)
      ctx.stroke()
      for (let g = 0; g < 38; g++) {
        const a = rng() * TAU,
          d = rng() * (t ? 26 : 12)
        const xx = x + Math.cos(a) * d - dir * rng() * span * 0.6,
          yy = y + Math.sin(a) * d * (t ? 1 : 0.54)
        const l = Math.round(cap(0.73 - 0.36 * u - 0.23 * Math.sin(a) + rng() * 0.16, 0.13, 1) * 255)
        ctx.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'
        ctx.beginPath()
        ctx.ellipse(
          xx,
          yy,
          (t ? 2 : 1.4) + rng() * 6,
          (t ? 2 : 1.2) + rng() * (t ? 5 : 3),
          dir * 0.13,
          0,
          TAU,
        )
        ctx.fill()
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  return map
}

export function woodedSlopes(scene, land, uniforms, world, high) {
  const rng = random(world.seed ^ 0xabed5)
  const map = groveAtlas(),
    verts = [],
    uv = [],
    scale = [],
    indices = []
  const structures = land.placements.filter((p) => p.kind !== 'pine' && p.kind !== 'maple')
  const tree = (x, y, z, h, kind, emphasis) => {
    const o = uv.length / 2
    for (let j = 0; j < 4; j++) {
      verts.push(x, y, z)
      uv.push(j % 2, j >> 1)
      scale.push(h, kind, emphasis)
    }
    indices.push(o, o + 1, o + 2, o + 1, o + 3, o + 2)
  }
  for (let i = 0; i < (high ? 2750 : 1150); i++) {
    const angle = rng() * TAU
    const [x, z] = course(angle, (rng() < 0.5 ? -1 : 1) * (36 + Math.pow(rng(), 1.7) * 120))
    const kind = rng() < 0.14 ? 1 : 0,
      tone = rng()
    const n = 2 + Math.floor(rng() * 8)
    for (let j = 0; j < n; j++) {
      const a = x + (rng() - 0.5) * 23,
        b = z + (rng() - 0.5) * 23,
        h = land.get(a, b)
      if (h < 2.8 || h > 112 || Math.abs(offsetFromRiver(a, b)) < 45) continue
      const blocked = land.cascades.some((f) => Math.abs(turn(angleOf(a, b) - f.a)) < 0.021)
      if (blocked) continue
      if (Math.abs(land.get(a + 1.5, b) - h) + Math.abs(land.get(a, b + 1.5) - h) > 3.6) continue
      if (structures.some((p) => Math.abs(p.x - a) < 6 && Math.abs(p.z - b) < 6)) continue
      tree(a, h - 0.68, b, 2.4 + rng() * 4.55, kind, tone)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('variant', new T.Float32BufferAttribute(scale, 3))
  g.setIndex(indices)
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...uniforms, treeMap: { value: map } },
    vertexShader:
      common +
      `
      attribute vec3 variant;
      varying vec3 wp, tint; varying vec2 vUv;
      void main(){
        float k=variant.y;
        vec3 side=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
        vec3 x=position+variant.x*(vec3(0.,uv.y,0.)+side*(uv.x-.5));
        x.x+=.13*uv.y*sin(uClock+position.z);
        wp=x;
        vUv=vec2((uv.x+k)*.5,uv.y);
        vec3 petals = uSeason<.5 ? vec3(1.,.61,.56) : (uSeason>1.5 ? vec3(.93,.32,.078) : pmoss);
        petals*=mix(.26,1.,uDay);
        tint=mix(pdeep,pbark,.19+.65*uv.y+.36*variant.z);
        tint=mix(tint,petals,k*(1.-uSnow)*(.18+.72*uv.y));
        tint=mix(tint,phaze,uSnow*(.26+.52*uv.y));
        gl_Position=projectionMatrix*viewMatrix*vec4(x,1.);
      }
    `,
    fragmentShader:
      common +
      `
      varying vec3 wp,tint; varying vec2 vUv;
      uniform sampler2D treeMap;
      void main(){
        vec4 tex=texture2D(treeMap,vUv);
        if (tex.a<.26) discard;
        float d=distance(cameraPosition,wp);
        vec3 crown=tint*(.41+tex.r*.85);
        gl_FragColor=vec4(washout(crown,wp,d),1.);
      }
    `,
  })
  const mesh = new T.Mesh(g, mat)
  scene.add(mesh)
  return { dispose: () => map.dispose() }
}

// Continue the mountains well beyond the turn-back boundary. An overlapping
// annulus avoids a rectangular rim when looking down from a high manual pass.
export function outerRidges(scene, uniforms, world, high) {
  const n = noiseTable(world.seed ^ 331)
  const cols = high ? 512 : 320,
    rings = high ? 30 : 18
  const points = [],
    index = []
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i <= cols; i++) {
      const radius = 415 + (310 * j) / rings,
        a = (i * TAU) / cols
      const x = radius * Math.cos(a),
        z = -radius * Math.sin(a)
      const noise = 0.63 * n(x / 45, z / 42) + 0.24 * n(x / 27, z / 24) + 0.13 * n(x / 15, z / 13)
      const portal = smooth((0.38 - Math.abs((249 - x) / Math.max(1, -z) - 0.26)) / 0.22)
      const h = -10 + smooth((radius - 415) / 46) * (38 + 145 * noise * noise) * (1 - 0.68 * portal)
      const k = points.length / 3
      points.push(x, h, z)
      if (i > 0 && j > 0) index.push(k, k - 1, k - cols - 2, k, k - cols - 2, k - cols - 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const hills = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader:
        common +
        `
      varying vec3 tone;
      void main(){
        float sun=smoothstep(-.41,.9,dot(normalize(normal),uSun));
        float d=distance(position,cameraPosition);
        float r=smoothstep(420.,700.,length(position.xz));
        vec3 c=mix(pdeep,pjade,.23+.67*sun);
        c=mix(c,pcloud,uSnow*(.5+.34*sun));
        tone=washout(mix(c,phaze,.18+.33*r),position,d);
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader:
        common +
        `
      varying vec3 tone;
      void main(){gl_FragColor=vec4(tone+grain()*.018,1.);}
    `,
    }),
  )
  scene.add(hills)
}

export function lakeSurface(scene, land, uniforms, high) {
  const { heights, stride } = land
  const pixels = Uint8Array.from(heights, (h) => Math.round(255 * cap((h + 12) / 20, 0, 1)))
  const heightMap = new T.DataTexture(pixels, stride, stride, T.RedFormat)
  heightMap.minFilter = heightMap.magFilter = T.LinearFilter
  heightMap.needsUpdate = true
  const target = new T.WebGLRenderTarget(high ? 640 : 320, high ? 360 : 180, {
    depthBuffer: true,
    stencilBuffer: false,
  })
  const reflected = new T.PerspectiveCamera()
  reflected.layers.set(0)
  const projection = new T.Matrix4()
  const water = new T.Mesh(
    new T.PlaneGeometry(SPAN, SPAN).rotateX(-Math.PI * 0.5),
    new T.ShaderMaterial({
      uniforms: {
        ...uniforms,
        bottom: { value: heightMap },
        mirrorMap: { value: target.texture },
        mirrorMatrix: { value: projection },
        uShore: { value: 1 / stride },
      },
      vertexShader: positionVertex,
      fragmentShader:
        common +
        `
        uniform sampler2D bottom,mirrorMap;
        uniform mat4 mirrorMatrix;
        uniform float uShore;
        varying vec3 wp;
        void main(){
          vec3 V=cameraPosition-wp;
          float d=length(V);
          V/=max(.01,d);
          vec2 tex=wp.xz/960.+.5;
          tex = tex*(1.-uShore)+uShore*.5;
          float depth = 12.-texture2D(bottom,tex).r*20.;
          vec2 uv = wp.xz*.013;
          float t = uClock;
          vec4 grain0=texture2D(uBrush,uv*vec2(.43,1.73)+vec2(t*.009,t*.026));
          vec4 grain1=texture2D(uBrush,uv*vec2(1.1,4.7)+vec2(t*-.017,-t*.049)+grain0.ar*.014);
          vec4 grain2=texture2D(uBrush,uv*vec2(3.4,13.)-vec2(t*.021,t*.092));
          vec2 wave = grain0.ar*.37+grain1.ra*.45+grain2.rg*.18-.5;
          vec4 pos=mirrorMatrix*vec4(wp,1.);
          vec2 probe = pos.xy/pos.w*.5+.5;
          vec2 distortion=wave*(.15+.14*exp(-d*.024))*vec2(.47,1.);
          vec3 reflection=texture2D(mirrorMap,clamp(probe+distortion,.002,.998)).rgb;
          float fresnel=.34+.53*pow(1.-sat(V.y),1.6);
          float shallow = 1.-smoothstep(.1,7.,depth+wave.x*3.);
          vec3 base=mix(plake,pjade,.36+wave.y*.75);
          base=mix(base,pbright,.31*shallow);
          base*=1.+.32*wave.y;
          vec3 color=mix(base,reflection,fresnel);
          float bank=1.-smoothstep(.05,.32,abs(depth-.18-.44*wave.y));
          float edge=1.-smoothstep(.05,.31,abs(depth-.88+sin(t*1.8+grain0.r*8.)*.4));
          color=mix(color,pcloud,(.46*bank+.28*edge)*(.44+grain1.b*.58));
          vec3 normal=normalize(vec3(wave.x*.93,1.,wave.y*1.28));
          vec3 reflected=reflect(-V,normal);
          float sunlight=pow(max(.0,dot(reflected,uSun)),320.);
          float path=pow(max(.0,dot(normalize(-V.xz),normalize(uSun.xz))),47.);
          path*=pow(max(.0,1.-abs(V.y-uSun.y)),6.);
          float glimmer = smoothstep(.54,.73,grain2.g+wave.y*.43);
          color+=pbright*(.38*sunlight+.32*path*glimmer+.086*glimmer);
          color+=pbright*.085*smoothstep(.45,.54,grain1.b);
          vec2 relative=wp.xz-uRider.xz;
          float along=dot(relative,uHeading);
          float crossWake=abs(dot(relative,vec2(uHeading.y,-uHeading.x)));
          float lowFlight=1.-smoothstep(5.,12.,uRider.y);
          float radius=length(vec2(along-.7,crossWake*1.51));
          float wake=pow(.5+.5*sin(radius*4.52-uClock*6.2),5.);
          color+=pbright*lowFlight*wake*exp(-radius*.18)*(.51+.28*uRider.w);
          color=washout(color,wp,d*.51);
          gl_FragColor=vec4(color+grain()*.016,1.);
        }
      `,
    }),
  )
  scene.add(water)
  const up = new T.Vector3(),
    forward = new T.Vector3()
  function draw(renderer, camera) {
    camera.updateMatrixWorld()
    reflected.position.copy(camera.position)
    reflected.position.y *= -1
    camera.getWorldDirection(forward)
    forward.y *= -1
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    up.y *= -1
    reflected.up.copy(up)
    reflected.lookAt(forward.add(reflected.position))
    reflected.projectionMatrix.copy(camera.projectionMatrix)
    reflected.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    reflected.updateMatrixWorld()
    projection.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)
    water.visible = false
    uniforms.uMirror.value = 1
    const px = uniforms.uPixel.value
    uniforms.uPixel.value = target.height / 756
    renderer.setRenderTarget(target)
    try {
      renderer.render(scene, reflected)
    } finally {
      water.visible = true
      renderer.setRenderTarget(null)
      uniforms.uMirror.value = 0
      uniforms.uPixel.value = px
    }
  }
  function resize(w, h, still = false) {
    const s = Math.min((still ? 1920 : high ? 720 : 344) / Math.max(w, h), 0.65)
    target.setSize(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)))
  }
  return {
    draw,
    resize,
    dispose: () => {
      target.dispose()
      heightMap.dispose()
    },
  }
}
