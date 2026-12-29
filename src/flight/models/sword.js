import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
} from 'three'
import { TAU, curve, plus, tint } from './brush.js'

const { cos, sin } = Math
const gold = 0xe8aa42,
  light = 0xffdc87,
  cyan = 0x75fff4,
  blue = 0x104968
const enchanted = [6, 0, 0]
const sample = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

export function sword(b) {
  b.paint = [0, 0, 0]
  const cross = [
    [0, 0.059, 0x0f6580],
    [0.09, 0.055, 0xb0fef7],
    [0.29, 0.049, 0x266277],
    [0.39, 0.044, 0x305568],
    [0.42, 0.042, 0xdbb35f],
    [0.45, 0.042, 0xffefae],
    [0.49, 0.04, 0xd5fffa],
    [0.86, 0.02, 0x72c1d5],
    [0.91, 0.014, 0x467481],
    [0.93, 0.012, cyan],
    [1, 0, 0xfaffff],
  ]
  const blade = [
    [-2.61, 0.001],
    [-2.08, 0.118],
    [-1.93, 0.166],
    [-1.78, 0.154],
    [0.66, 0.161],
    [1.08, 0.213],
    [1.19, 0.16],
  ]
  for (let side of [1, -1]) {
    for (let up of [1, -1]) {
      b.surface(blade.length - 1, cross.length - 1, (t, v, i, j) => {
        const [z, w] = blade[i],
          [u, h, c] = cross[j]
        const p = [w * side * u, -0.064 + up * h * Math.min(1, w / 0.118), z]
        return [p, up > 0 ? c : tint(c, 0.71), j === 1 || j >= 9 ? enchanted : b.paint]
      })
    }
    // The inlaid brass cleft follows the sword spine to the tip.
    b.tube(
      [
        [side * 0.013, -0.009, 0.94],
        [side * 0.05, -0.009, 0.84],
        [side * 0.012, 0.001, 0.66],
      ],
      0.009,
      light,
      4,
    )
    for (let z of [-1.67, -1.32, -0.89, 0.87]) {
      b.tube(
        [
          [0, 0.002, z - 0.19],
          [side * 0.038, -0.004, z],
          [0, 0.001, z + 0.119],
        ],
        0.007,
        gold,
        4,
      )
    }
    const guard = [
      [0, 0.004, 1.31],
      [0.21, 0.041, 1.224],
      [0.343, 0.063, 1.08],
      [0.411, 0.102, 0.967],
      [0.482, 0.148, 0.901],
      [0.562, 0.238, 0.798],
    ].map(([x, y, z]) => [x * side, y, z])
    const p = sample(24, (u) => curve(guard, u))
    b.tube(p, (t) => (1 - t) * 0.087 + 0.013, blue, 9)
    b.tube(
      p.map(([x, y, z], i) => [x, y + 0.083 * (1 - i / 24), z]),
      (t) => (1 - t) * 0.033 + 0.006,
      light,
      6,
    )
    b.tube(
      p.map(([x, y, z], i) => [x, y + 0.03, z + 0.087 * (1 - i / 24)]),
      (t) => (1 - t) * 0.026 + 0.001,
      cyan,
      5,
      enchanted,
    )
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = p[i * 4 + 4]
      const h = 0.29 - 0.043 * i
      const sweep = [
        [x, y, z],
        [x + side * h * 0.45, y + 0.05, z + 0.048],
        [x + side * h * 0.887, y + 0.066, z],
        [x + side * h, y + 0.104, z - 0.057],
      ]
      const controls = sample(12, (t) => curve(sweep, t))
      b.tube(controls, (t) => 0.039 * (1 - 0.954 * t), i === 1 ? blue : gold, 7)
      b.tube(
        controls.map(([u, v, w], j) => [u, v + 0.041 * (1 - j / 12), w]),
        (t) => 0.013 * (1 - t),
        light,
        4,
      )
    }
    b.tube(
      [
        [0, 0.03, 1.33],
        [0.075 * side, 0.119, 1.201],
        [0.097 * side, 0.103, 1.121],
        [0, 0.041, 1.074],
      ],
      0.014,
      gold,
      7,
    )
  }
  b.orb([0, 0.051, 1.248], [0.134, 0.108, 0.13], gold, 12, 8)
  b.orb([0, 0.066, 1.295], [0.094, 0.095, 0.108], blue, 12, 8)
  b.orb([0, 0.089, 1.338], [0.064, 0.061, 0.074], cyan, 12, 8, enchanted)
  b.tube(
    [
      [0, -0.024, 1.25],
      [0, -0.024, 1.88],
    ],
    0.05,
    0x174057,
    11,
  )
  for (const sign of [-1, 1]) {
    b.tube(
      sample(b.low ? 24 : 70, (u) => [
        0.051 * sin(sign * 4 * TAU * u),
        -0.024 + 0.051 * cos(4 * TAU * u),
        1.361 + 0.511 * u,
      ]),
      0.007,
      gold,
      5,
    )
  }
  for (const z of [1.341, 1.38, 1.81, 1.84, 1.919]) {
    b.tube(
      [
        [0, -0.024, z - 0.015],
        [0, -0.024, z + 0.015],
      ],
      0.061,
      gold,
      12,
    )
  }
  b.orb([0, -0.024, 1.91], [0.083, 0.081, 0.12], gold, 10)
  b.orb([0, -0.021, 1.963], [0.061, 0.061, 0.077], 0x1a8787, 10)
  b.orb([0, -0.024, 2.003], [0.037, 0.037, 0.065], cyan, 8, 5, enchanted)
  const cord = [
    [0, 0, 1.998],
    [0.107, -0.023, 2.056],
    [0.165, -0.107, 2.154],
    [0.268, -0.084, 2.294],
  ]
  b.tube(
    sample(12, (t) => curve(cord, t)),
    0.018,
    0xe44831,
    7,
    (t) => [5, t * 0.32, 0.036],
  )
  b.orb(cord.at(-1), [0.043, 0.043, 0.069], gold, 9, 6, [5, 0.32, 0.036])
  for (let i = -3; i <= 3; i++) {
    const phase = i * 0.57
    b.tube(
      sample(14, (t) =>
        plus(cord.at(-1), [
          0.149 * t + i * 0.015 * t,
          0.043 * t * sin(4 * t + phase),
          0.47 * t + 0.02 * t * cos(phase),
        ]),
      ),
      (t) => 0.019 * (1 - 0.96 * t),
      i === 2 ? light : i % 2 ? 0xf45434 : 0xc9261b,
      5,
      (t) => [5, 0.32 + 0.68 * t, phase],
    )
  }
}

/** A tapered luminous wake, drawn in one pass. The glowing threads part around the rider. */
export function createWake(uniforms, low = false) {
  const vertices = [],
    ink = [],
    index = []
  const steps = low ? 35 : 64
  for (let i = 0; i < (low ? 12 : 18); i++) {
    const s = i % 2 ? 1 : -1
    const layer = Math.floor(i / 2)
    for (let j = 0; j <= 64; j++) {
      const a = vertices.length / 3,
        t = j / steps
      for (const edge of [-1, 1]) {
        vertices.push(s, t, edge)
        ink.push(layer, 0.68 * i + 1.2, 0)
      }
      if (j) index.push(a - 2, a, a - 1, a - 1, a, a + 1)
    }
  }
  for (let i = 0; i < (low ? 53 : 104); i++) {
    const k = vertices.length / 3
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      vertices.push(x, y, i % 2 ? -1 : 1)
      ink.push(0, (i + 0.911) * 17.72127, 1)
    }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const g = new BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  g.setAttribute('ink', new Float32BufferAttribute(ink, 3))
  const m = new ShaderMaterial({
    uniforms,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec3 ink;
      varying vec3 vHue;
      varying float vAlpha;
      varying vec2 vCoord;
      uniform float uTime, uTurn, uBoost;
      void main() {
        float phase=ink.y;
        float layer=ink.x;
        float flow=uTime;
        float boost=1.0+uBoost;
        vec4 eye;
        if(ink.z<0.5) {
          float t=position.y;
          float side=position.x;
          float d=t*t*boost;
          float w=sin(t*3.14159);
          float off=phase+sin(8.0*t-4.0*flow+phase);
          float x=0.042+0.165*smoothstep(0.0,.094,t);
          float z=-2.59+t*(7.1+1.25*uBoost);
          float spread=d*(1.35+0.25*sin(phase));
          float r=layer<0.5?(.16+w*.32):layer<1.5?.05:.009+.005*sin(phase);
          r*=w*boost;
          float start=smoothstep(.0,.18,t);
          x+=spread*.25+(.04+spread*.25)*sin(off+9.0*t-flow*3.5)*start;
          x+=layer<1.5?0.0:(.065+spread*.42)*start*abs(sin(phase));
          float y=(.024+spread*.24)*cos(phase+10.0*t-flow*2.)-.071-d*.14;
          vec3 path=vec3(x*side-uTurn*d*1.64,y,z);
          eye=modelViewMatrix*vec4(path,1.);
          eye.xy+=vec2(position.z*r,.32*position.z*r*side)*length(modelMatrix[0].xyz);
          vHue=layer>6.0?vec3(1.,.63,.14):layer<1.5?vec3(.0,.75,.64):vec3(.25,.95,1.);
          vAlpha=w*mix(.09,.52,step(1.5,layer))*boost;
          vCoord=vec2(position.z,0.);
        } else {
          float t=fract(phase+flow*(.59+.1*cos(phase)));
          float radius=(.21+.85*t)*(.8+.52*sin(phase));
          vec3 p=vec3(radius*position.z-uTurn*t*t*.6,-.031+t*sin(phase*2.)*.55,-1.55+t*5.9);
          eye=modelViewMatrix*vec4(p,1.);
          eye.xy+=position.xy*(.013+.009*cos(3.*phase))*length(modelMatrix[0].xyz)*boost;
          vHue=sin(phase)<.0?vec3(.19,.87,1.):vec3(1.,.73,.22);
          vAlpha=sin(t*3.14159)*.98;
          vCoord=position.xy;
        }
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vHue;
      varying float vAlpha;
      varying vec2 vCoord;
      void main() {
        float fade=max(1.-length(vCoord),0.);
        gl_FragColor=vec4(vHue,vAlpha*fade*fade);
        #include <colorspace_fragment>
      }
    `,
  })
  m.forceSinglePass = true
  const mesh = new Mesh(g, m)
  mesh.name = 'Sword wake'
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  return mesh
}
