import * as T from 'three'
import { random, TAU } from './land.js'
import { common } from './pigment.js'

// One articulated, instanced crane. The wing articulates at the shoulder
// and bends at the wrist instead of rotating as a single rigid triangle.
function craneGeometry() {
  const g = new T.InstancedBufferGeometry()
  const position = [],
    pigment = [],
    joints = [],
    elements = []
  function vertex(x, y, z, hex, bend = 0) {
    position.push(x, y, z)
    pigment.push(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255)
    joints.push(bend)
    return joints.length - 1
  }
  function quad(a, b, c, d) {
    elements.push(a, b, c, a, c, d)
  }
  function ellipse(x, y, z, w, h, d, col) {
    let base = joints.length
    for (let i = 0; i <= 5; i++) {
      const a = Math.PI * (i / 5 - 0.5)
      for (let j = 0; j < 8; j++) {
        const b = (TAU * j) / 8
        vertex(
          x + w * Math.cos(a) * Math.cos(b),
          y + h * Math.sin(a),
          z + d * Math.cos(a) * Math.sin(b),
          col,
        )
        if (i > 0) {
          const l = base + i * 8 + j,
            r = base + i * 8 + ((j + 1) % 8)
          quad(l - 8, r - 8, r, l)
        }
      }
    }
  }
  function taper(pts, color) {
    const start = joints.length
    pts.forEach(([x, y, z, r], i) => {
      for (let j = 0; j < 5; j++) {
        const a = (TAU * j) / 5
        vertex(x + r * Math.cos(a), y + r * Math.sin(a), z, color)
        if (i > 0) {
          const l = start + i * 5 + j,
            r = start + i * 5 + ((j + 1) % 5)
          quad(l - 5, r - 5, r, l)
        }
      }
    })
  }
  const ink = 0x142a33,
    belly = 0xd7dbcf,
    white = 0xfffcf0
  ellipse(0, 0, 0.02, 0.154, 0.151, 0.474, belly)
  ellipse(0, 0.039, 0.04, 0.128, 0.127, 0.46, white)
  taper(
    [
      [0, 0, -0.28, 0.12],
      [0, 0.035, -0.46, 0.078],
      [0, 0.048, -0.66, 0.058],
      [0, 0.081, -0.85, 0.047],
      [0, 0.086, -1.01, 0.056],
    ],
    ink,
  )
  taper(
    [
      [0, 0.044, -0.39, 0.066],
      [0, 0.08, -0.6, 0.038],
      [0, 0.112, -0.81, 0.023],
      [0, 0.126, -1, 0.029],
    ],
    white,
  )
  ellipse(0, 0.087, -1.01, 0.077, 0.071, 0.125, white)
  ellipse(0, 0.137, -1.038, 0.057, 0.03, 0.068, 0xc43e26)
  taper(
    [
      [0, 0.084, -1.06, 0.048],
      [0, 0.076, -1.195, 0.028],
      [0, 0.052, -1.352, 0.003],
    ],
    0x8e743f,
  )
  taper(
    [
      [0, 0.053, 0.29, 0.106],
      [0, 0.063, 0.5, 0.119],
      [0, 0.074, 0.68, 0.014],
    ],
    ink,
  )
  for (const s of [-1, 1]) {
    taper(
      [
        [0.061 * s, -0.07, 0.21, 0.028],
        [0.039 * s, -0.078, 0.66, 0.017],
        [0.051 * s, -0.123, 1.03, 0.011],
        [0.093 * s, -0.131, 1.18, 0.003],
      ],
      ink,
    )
    ellipse(s * 0.064, 0.089, -1.057, 0.012, 0.013, 0.009, ink)
    const jointsX = [0, 0.25, 0.59, 0.88, 1.1, 1.32, 1.49],
      lead = [-0.24, -0.18, -0.26, -0.284, -0.124, 0.127, 0.39]
    const back = [0.31, 0.46, 0.475, 0.36, 0.33, 0.39, 0.396],
      rise = [0, 0.055, 0.138, 0.194, 0.231, 0.203, 0.125]
    let last
    for (let i = 0; i < jointsX.length; i++) {
      const v = jointsX[i],
        h = rise[i],
        z = lead[i],
        r = back[i],
        black = i >= 5
      const a = vertex(v * s, h, z, black ? ink : white, 1)
      const b = vertex(v * s, h + 0.036, z * 0.42 + r * 0.58, black ? ink : white, 1)
      const c = vertex(v * s, h - 0.032, r, i >= 4 ? ink : belly, 1)
      if (last) {
        quad(last[0], last[1], b, a)
        quad(last[1], last[2], c, b)
      }
      last = [a, b, c]
    }
    for (let j = 0; j < 15; j++) {
      const t = j / 14,
        v = 0.23 + t * 1.18,
        r = 0.39 + 0.075 * Math.cos(t * 5.1)
      const u = 0.076 + Math.sin(t * 3.14) * 0.182
      const h = 0.053 + 0.18 * t
      const col = j > 3 ? (j % 2 ? 0x122833 : 0x1d3942) : 0xcdd8d8
      quad(
        vertex(v * s, h, r - 0.21, col, 1),
        vertex((v + 0.137) * s, h + 0.018, r - 0.24, col, 1),
        vertex((v + 0.09 + 0.078 * t) * s, h - 0.042, r + u - 0.042, col, 1),
        vertex((v + 0.065 * t) * s, h - 0.06, r + u, col, 1),
      )
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('ink', new T.Float32BufferAttribute(pigment, 3))
  g.setAttribute('wing', new T.Float32BufferAttribute(joints, 1))
  g.setIndex(elements)
  return g
}

export function cranes(scene, uniforms, world, high) {
  const g = craneGeometry()
  const rng = random(3513 ^ world.seed),
    flocks = high ? 5 : 3,
    sites = []
  for (let i = 0; i < flocks; i++)
    for (let j = 0; j < (high ? 7 : 5); j++) {
      const rank = (j % 2 === 0 ? 1 : -1) * Math.ceil(j / 2)
      const a = (TAU * i) / flocks + 0.245 - Math.abs(rank) * 0.018 + rng() * 0.008
      const altitude = (i === 0 ? 29.25 : 27 + 12 * i) + rank * 1.3 + rng() * 1.96
      const lane = (i === 0 ? 4 : 0) + rank * 4.5
      sites.push(a, lane, altitude, TAU * rng())
    }
  g.setAttribute('formation', new T.InstancedBufferAttribute(new Float32Array(sites), 4))
  g.instanceCount = sites.length / 4
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader:
      common +
      `
      attribute vec3 ink;
      attribute float wing;
      attribute vec4 formation;
      varying vec3 tint;
      vec2 course(float a,float shift){
        float r=240.+12.*cos(4.*a)-7.*cos(7.*a)+4.*cos(9.*a)+shift;
        return r*vec2(cos(a),-sin(a));
      }
      void main(){
        float phase=formation.w;
        float a=formation.x+uClock*.041;
        float lane=formation.y+sin(uClock*.36+phase)*1.6;
        vec2 river=course(a,lane);
        vec2 forward=normalize(course(a+.009,lane)-course(a-.009,lane));
        vec3 pos=position;
        float flap=uClock*4.36+phase;
        float amplitude=.35+.65*smoothstep(-.6,.4,sin(phase+uClock*.76));
        if(wing>.5){
          float r=abs(pos.x);
          float shoulder=.58*sin(flap)*amplitude;
          float wrist=.3*sin(flap-1.12)*amplitude;
          float elbow=min(.8,r);
          float hand=max(.0,r-.8);
          pos.y+=sin(shoulder)*elbow+sin(shoulder+wrist)*hand;
          pos.x=sign(pos.x)*(cos(shoulder)*elbow+cos(shoulder+wrist)*hand);
        }
        pos*=1.03+.15*cos(phase);
        pos.y+=.54*sin(phase+uClock*1.16)-.048*sin(flap);
        float altitude=formation.z+3.6*sin(a*3.)+.83*sin(phase+uClock*.6);
        vec3 flockCentre=vec3(river.x,altitude,river.y);
        float approach=distance(uRider.xyz,flockCentre);
        float diverge=1.-smoothstep(.0,19.,approach);
        altitude+=diverge*5.6;
        pos.y+=wing*diverge*.21*sin(flap*2.);
        vec2 p=river-forward*pos.z+vec2(-forward.y,forward.x)*pos.x;
        vec3 wp=vec3(p.x,altitude+pos.y,p.y);
        float d=distance(cameraPosition,wp);
        tint=washout(ink*mix(vec3(.57,.72,.88),vec3(1.),uDay),wp,d);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
      }
    `,
  })
  const flock = new T.Mesh(g, mat)
  flock.frustumCulled = false
  scene.add(flock)
}

// Particles are wrapped in world space, not glued to the viewport. Their
// apparent wind changes with heading and speed, including while ascending.
export function driftingLeaves(scene, uniforms, world, high) {
  const rng = random(0x1afe ^ world.seed)
  const seeds = [],
    values = []
  for (let j = 0; j < (high ? 1440 : 740); j++) {
    seeds.push((rng() - 0.5) * 56, (rng() - 0.5) * 36, (rng() - 0.5) * 56)
    values.push(rng(), rng(), rng())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  g.setAttribute('dna', new T.Float32BufferAttribute(values, 3))
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader:
      common +
      `
      attribute vec3 dna;
      varying vec3 traits;
      varying float opacity,spin;
      void main(){
        float snow=uSnow, leaf=1.-snow;
        vec3 radius=vec3(56.,36.,56.);
        vec3 delta=position-cameraPosition;
        float time=uClock*(.7+dna.y*.6);
        delta.x+=.72*time+leaf*.5*sin(time+dna.x*277.);
        delta.z+=.51*time+.7*sin(time*1.5+dna.y*116.);
        delta.y-=time*(1.11+snow*.86+dna.x*.84);
        delta=mod(delta+radius*.5,radius)-radius*.5;
        vec3 P=cameraPosition+delta;
        float d=length(delta);
        float fade=(1.-smoothstep(14.,27.,d))*smoothstep(2.,6.,d);
        spin=dna.y*5.46+time*(1.31+2.17*dna.z);
        traits=dna;
        opacity=fade*(.34+dna.z*.64)*smoothstep(.18,.96,P.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
        float size=mix(112.,63.,snow)*(.57+dna.y*.86);
        gl_PointSize=clamp(uPixel*size/max(.1,gl_Position.w),1.,min(74.,uPixel*24.));
      }
    `,
    fragmentShader:
      common +
      `
      varying vec3 traits;
      varying float opacity,spin;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float c=cos(spin),s=sin(spin);
        vec2 p=mat2(c,s,-s,c)*uv;
        float roll=.59+.4*sin(spin*.71);
        float glow=(1.-uDay)*.82;
        bool firefly=uSeason>.5&&uSeason<1.5;
        bool maple=uSeason>1.5&&uSeason<2.5;
        vec3 col=mix(vec3(1.,.45,.41),vec3(1.,.96,.86),traits.z);
        if(maple)col=mix(vec3(.82,.23,.08),vec3(1.,.74,.19),traits.x);
        if(firefly)col=vec3(1.,.97,.53);
        vec2 leaf=vec2(p.x,p.y/roll*1.58);
        float shape=length(leaf+vec2(.0,.08*(1.-abs(leaf.x))));
        float notch=smoothstep(.35,.45,leaf.x)*(1.-smoothstep(.0,.06,abs(leaf.y)))*.11;
        float petal=1.-smoothstep(.29,.45,shape+notch);
        float mote=1.-smoothstep(.0,.46,length(p));
        float cover=mix(petal,mote,firefly?1.:max(glow,uSnow));
        col=mix(col,pcloud,uSnow);
        col=mix(col,vec3(.92,.98,1.),(1.-uDay)*uSnow);
        col=mix(col,vec3(1.,.81,.25),glow*(1.-uSnow));
        gl_FragColor=vec4(col,opacity*cover);
      }
    `,
  })
  const leaves = new T.Points(g, mat)
  leaves.renderOrder = 6
  leaves.frustumCulled = false
  leaves.layers.set(1)
  scene.add(leaves)
  return leaves
}

// Thin tapered strokes emphasise the change in speed, with no full-screen
// blur or filter. Their camera-space positions also work for tiled photos.
export function slipstream(scene, uniforms, high) {
  const rng = random(5132),
    vertex = [],
    uv = [],
    faces = []
  for (let i = 0; i < (high ? 78 : 42); i++) {
    const a = rng() * TAU,
      r = 2.5 + rng() * 4.8,
      phase = rng()
    for (let j = 0; j < 4; j++) {
      vertex.push(r * Math.sin(a), r * Math.cos(a), phase)
      uv.push(j % 2, j >> 1)
    }
    const k = i * 4
    faces.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertex, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  const mat = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader:
      common +
      `
      varying float opacity;
      void main(){
        float phase=fract(position.z+uClock*(.96+position.z*.61));
        float front=-16.+phase*13.;
        float depth=front-uv.y*(2.+3.*position.z);
        vec2 side=normalize(vec2(-position.y,position.x));
        vec2 width=side*(uv.x-.5)*mix(.024,.002,uv.y);
        vec2 p=position.xy+width;
        opacity=.43*uRider.w*uRider.w*(1.-uv.y)*smoothstep(.03,.47,phase);
        opacity*=1.-smoothstep(.8,1.,phase);
        gl_Position=projectionMatrix*vec4(p,depth,1.);
      }
    `,
    fragmentShader:
      common +
      `
      varying float opacity;
      void main(){gl_FragColor=vec4(mix(pbright,vec3(.53,.96,1.),.54),opacity);}
    `,
  })
  const gust = new T.Mesh(g, mat)
  gust.layers.set(1)
  gust.frustumCulled = false
  gust.renderOrder = 7
  scene.add(gust)
  return gust
}
