import { Brush, TAU, lerp, plus, tint } from './brush.js'

const { sin, cos } = Math
const bark = 0x382d27

function source(n) {
  let state = n * 37 + 461
  return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
}

// The branch structure is real geometry. Facing leaf sprays rotate about the
// tips of individual twigs and branch joints, keeping a volumetric crown.
export function grove(evergreen, variant) {
  const near = new Brush(),
    far = new Brush()
  const rng = source(variant + 43)
  const kind = evergreen ? 1 : 2
  const bend = (rng() - 0.5) * 0.41
  const lean = 0.064 + rng() * 0.058
  const twist = rng() * TAU
  function trunk(t) {
    const a = twist + 5.3 * t
    return [bend * t + lean * t * sin(a), t, 0.093 * t * cos(a)]
  }
  const top = evergreen ? 0.916 : 0.823
  const trunkPath = [-0.22, 0.04, 0.168, 0.311, 0.486, 0.61, 0.814, top].map(trunk)
  const trunkColor = (t) => tint(bark, 0.53 + 0.8 * t)
  near.tube(trunkPath, (t) => 0.033 - 0.026 * t, trunkColor, 6)
  far.tube(
    [trunkPath[0], trunkPath[3], trunkPath[4], trunkPath[6], trunkPath[7]],
    (t) => 0.029 - 0.022 * t,
    trunkColor,
    3,
  )

  function spray(center, width, height, light, both = true) {
    const frame = rng() > 0.5 ? 0 : 1
    const tileY = evergreen ? 0 : 0.5
    const a = (rng() - 0.5) * (evergreen ? 0.22 : 0.74)
    for (const brush of both ? [near, far] : [near]) {
      const ids = []
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const sx = width * x,
          sy = height * y
        const dx = cos(a) * sx - sin(a) * sy
        const dy = sin(a) * sx + cos(a) * sy
        // Store the view-plane offsets in the two spare colour channels.
        ids.push(
          brush.vertex(
            center,
            [dx, dy, light],
            [both ? kind : kind + 4, 0.25 + frame * 0.5 + x * 0.246, tileY + 0.25 - y * 0.246],
          ),
        )
      }
      const [x, y, z, w] = ids
      brush.indices.push(x, y, z, z, y, w)
    }
  }

  const count = evergreen ? 9 : 8
  for (let j = 0; j < count; j++) {
    const a = twist + 2.382 * j + rng() * 0.33
    const t = j / (count - 1)
    const h = (evergreen ? 0.224 : 0.31) + (evergreen ? 0.57 : 0.49) * t + rng() * 0.041
    const stem = trunk(h)
    const spread = evergreen ? 0.231 - 0.117 * t : 0.259 - 0.135 * t
    const l = spread * (0.74 + 0.54 * rng())
    const rise = evergreen ? 0.053 + 0.041 * rng() : 0.097 + 0.064 * rng()
    const tip = plus(stem, [l * cos(a), rise, l * sin(a)])
    const elbow = plus(stem, [cos(a - 0.28) * l * 0.45, rise * 0.207, sin(a - 0.28) * l * 0.45])
    const nub = plus(stem, [cos(a + 0.018) * l * 0.817, rise * 0.48, sin(a + 0.018) * l * 0.817])
    near.tube([stem, elbow, nub, tip], (u) => (0.015 - 0.005 * t) * (1 - 0.67 * u), bark, 4)
    far.tube([stem, nub, tip], (u) => 0.011 - 0.007 * u, bark, 3)
    const w = (evergreen ? 0.157 - 0.059 * t : 0.171 - 0.032 * t) * (0.829 + 0.464 * rng())
    const d = evergreen ? w * 0.717 : w * (0.849 + 0.231 * sin(j * 7 + twist))
    const brightness = 0.7 + 0.27 * t + 0.18 * rng()
    spray(tip, w, d, brightness)
    for (let i = 0; i < 3; i++) {
      const angle = a + (i % 2 ? 1 : -1) * (0.69 + 0.86 * rng())
      const p = i === 0 ? elbow : nub
      const r = w * (0.55 + 0.485 * rng())
      const q = plus(p, [cos(angle) * r, rise * (0.44 + 0.73 * rng()), sin(angle) * r])
      const joint = lerp(p, q, 0.69)
      joint[1] -= 0.023
      near.tube([p, joint, q], (u) => 0.007 * (1 - u * 0.73), bark, 3)
      spray(q, w * (0.55 + i * 0.049), d * 0.65, brightness * 0.88, i === 1)
      const bud = plus(q, [cos(angle + 0.56) * w * 0.434, d * 0.262, sin(angle + 0.56) * w * 0.42])
      spray(bud, w * 0.41, d * 0.432, brightness * 1.083, false)
    }
  }
  const tip = trunk(top)
  spray(tip, evergreen ? 0.146 : 0.192, evergreen ? 0.153 : 0.19, 1.2)
  for (let i = 0; i < 4; i++) {
    const a = rng() * TAU
    const q = plus(tip, [cos(a) * 0.068, rng() * 0.031, sin(a) * 0.067])
    spray(q, 0.097, evergreen ? 0.086 : 0.134, 1.07, false)
  }
  return { geometry: near.build(), far: far.build(), height: 1 }
}

export const branches = /* glsl */ `
  uniform float uClock, uLeafRange;
  varying vec4 vStem;
`

export const sprays = /* glsl */ `
  float phase=instanceMatrix[3].x*1.137+instanceMatrix[3].z*.72;
  if(ink.x==3. || ink.x==4.) phase=position.x*.55+position.z*.91;
  float brightness=color.b;
  vStem=vec4(ink,.5+.5*sin(phase));
  if(ink.x>.5) {
    mat3 basis=mat3(modelViewMatrix*instanceMatrix);
    vec3 side=normalize(vec3(basis[0].x,basis[1].x,basis[2].x));
    vec3 up=normalize(vec3(basis[0].y,basis[1].y,basis[2].y));
    float growth=1.;
    if(ink.x>=5.) {
      float d=length(cameraPosition-instanceMatrix[3].xyz);
      growth=1.-smoothstep(uLeafRange*.78,uLeafRange,d);
      vStem.x-=4.;
    }
    transformed+=growth*(side*color.r+up*color.g);
    float sway=vStem.x>=3.?.05:.009*position.y;
    transformed.x+=sway*sin(phase+uClock*1.47+position.x*3.);
    transformed.z+=sway*cos(phase+uClock*1.27+position.z*3.);
    vColor.rgb=vec3(brightness);
  }
`

export const paintLeaves = (src) =>
  /* glsl */ `
  uniform vec3 uLight, uLeavesA, uLeavesB;
  uniform float uSnow;
  uniform sampler2D uLeaves;
  varying vec4 vStem;
` +
  src.replace(
    '#include <color_fragment>',
    /* glsl */ `
  #include <color_fragment>
  vec4 mask=texture2D(uLeaves,vStem.yz);
  if(vStem.x>.5) {
    if(mask.a<.265)discard;
    float recover=1./max(.492,mask.a);
    float light=min(1.,mask.r*recover);
    float hue=mask.b*recover*.46+vStem.w*.54;
    float tone=clamp(1.098*light+.51*hue-.284,.0,1.);
    vec3 pine=mix(vec3(.005,.031,.035),vec3(.115,.293,.151),tone*tone);
    vec3 blossom=mix(uLeavesA,uLeavesB,clamp(tone*1.126,.0,1.));
    vec3 dye=vStem.x<1.5 ? pine : blossom*(.61+light*.584);
    if(vStem.x>2.5) {
      vec3 moss=mix(vec3(.009,.033,.019),vec3(.167,.285,.072),tone);
      dye=vStem.x>3.5 ? mix(moss,blossom,.46) : moss;
    }
    float snow=smoothstep(.16,.87,mask.g)*uSnow;
    dye=mix(dye,vec3(.88,.94,.99)*(.32+light*.74),snow);
    diffuseColor.rgb*=dye;
  }
  diffuseColor.rgb*=uLight;
`,
  )
