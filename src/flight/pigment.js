import * as T from 'three'
import { cap, mix, noiseTable, random, smooth, TAU } from './land.js'

// Hand-picked pigments in display sRGB. The custom passes work directly in the
// display palette while Three's built-in meshes use linear-light conversion.
const day = {
  high: 0x438ca5,
  low: 0xffefcd,
  haze: 0xc3dcd0,
  cloud: 0xfff6da,
  deep: 0x062c3d,
  bark: 0x0d3b3a,
  jade: 0x209484,
  moss: 0x79b267,
  gold: 0xe7c581,
  lake: 0x147676,
  bright: 0xffe9b5,
  orb: 0xe13411,
}
const summer = {
  ...day,
  high: 0x347d99,
  haze: 0xbcddd9,
  low: 0xfdeac9,
  deep: 0x0d3942,
  bark: 0x164b4a,
  jade: 0x1e8476,
  moss: 0x88ad55,
  lake: 0x19747b,
}
const autumn = {
  ...day,
  high: 0x628994,
  haze: 0xe2d3b7,
  low: 0xffe1ad,
  cloud: 0xfff1cb,
  deep: 0x173d50,
  bark: 0x284447,
  jade: 0x598078,
  moss: 0xcd8242,
  gold: 0xffce6d,
  lake: 0x35797b,
}
const winter = {
  ...day,
  high: 0x5e84a5,
  haze: 0xd0dfe6,
  low: 0xffefdc,
  cloud: 0xf8f6ec,
  deep: 0x183951,
  bark: 0x264453,
  jade: 0x4a7c93,
  moss: 0xc8e0df,
  gold: 0xfaf6cf,
  lake: 0x52879a,
}
const evening = {
  high: 0x516489,
  low: 0xffb176,
  haze: 0xe9b79b,
  cloud: 0xffd8af,
  deep: 0x152b48,
  bark: 0x203a4a,
  jade: 0x41706d,
  moss: 0xb99356,
  gold: 0xffac53,
  lake: 0x315a69,
  bright: 0xffcb74,
  orb: 0xff6921,
}
const night = {
  high: 0x060c29,
  low: 0x5b7899,
  haze: 0x456886,
  cloud: 0x94b6c0,
  deep: 0x041324,
  bark: 0x0c2233,
  jade: 0x11405c,
  moss: 0x247583,
  gold: 0x7dc9d2,
  lake: 0x073351,
  bright: 0x9ef3fc,
  orb: 0xfffadc,
}

const S = [day, summer, autumn, winter, evening, night].map((palette) =>
  Object.fromEntries(
    Object.entries(palette).map(([key, hex]) => [
      key,
      new T.Color().setHex(hex, T.LinearSRGBColorSpace),
    ]),
  ),
)

function brushTexture() {
  const n = noiseTable(0x1ca7),
    res = 512,
    bytes = new Uint8Array(res * res * 4)
  let k = 0
  for (let j = 0; j < res; j++)
    for (let i = 0; i < res; i++) {
      const x = i / res,
        y = j / res
      const a = n(x * 4, y * 4, 4),
        b = n(x * 8 + 2, y * 8, 8)
      const c = n(x * 16, y * 16, 16),
        d = n(x * 32, y * 32, 32)
      const e = n(x * 64, y * 64, 64),
        f = n(x * 128, y * 128, 128),
        g = n(x * 256, y * 256, 256)
      // R: wash, G: granulation, B: ridged dry brush, A: cloud folds.
      bytes[k++] = Math.round(
        (a * 0.29 + b * 0.25 + c * 0.2 + d * 0.12 + e * 0.08 + f * 0.04 + g * 0.02) * 255,
      )
      bytes[k++] = Math.round((e * 0.38 + f * 0.34 + g * 0.28) * 255)
      bytes[k++] = Math.round(
        255 *
          (Math.abs(c * 2 - 1) * 0.36 +
            Math.abs(d * 2 - 1) * 0.32 +
            Math.abs(e * 2 - 1) * 0.2 +
            Math.abs(f * 2 - 1) * 0.12),
      )
      bytes[k++] = Math.round(255 * (a * 0.45 + b * 0.3 + c * 0.15 + d * 0.1))
    }
  const map = new T.DataTexture(bytes, res, res)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function pigments(settings) {
  const brush = brushTexture()
  const uniforms = {
    uBrush: { value: brush },
    uClock: { value: 0 },
    uDay: { value: 1 },
    uSeason: { value: 0 },
    uSun: { value: new T.Vector3() },
    uSnow: { value: 0 },
    uDusk: { value: 0 },
    uMirror: { value: 0 },
    uPixel: { value: 1 },
    uRider: { value: new T.Vector4() },
    uHeading: { value: new T.Vector2() },
  }
  for (const key in day) uniforms['p' + key] = { value: new T.Color() }
  const clockLight = new T.HemisphereLight(0xffefda, 0x7c8875, 1.8)
  const ray = new T.DirectionalLight(0xffe4b3, 2)
  const fog = new T.FogExp2(0xd7e6d5, 0.0043)
  let currentSeason = -1,
    prevHour = NaN,
    snow = 0
  function update(dt, t, opt) {
    uniforms.uClock.value = t
    const hour = opt.hour,
      season = opt.season
    if (currentSeason === season && prevHour === hour && Math.abs(snow - +(season === 3)) < 0.001) return
    const phase = ((hour - 6) * TAU) / 24
    const daylight = Math.sin(phase)
    const daylightRatio = smooth((daylight + 0.19) / 0.39)
    const sunset = (1 - smooth((daylight - 0.03) / 0.48)) * smooth((daylight + 0.21) / 0.21)
    const solarHeight = 0.145 + 0.145 * Math.pow(Math.abs(daylight), 0.7)
    const horizontalOffset = -0.198 + 0.079 * Math.cos(phase)
    uniforms.uSun.value.set(horizontalOffset, solarHeight, -1).normalize()
    uniforms.uDusk.value = sunset
    uniforms.uDay.value = daylightRatio
    uniforms.uSeason.value = season
    const blend = currentSeason < 0 || opt.reducedMotion || !dt ? 1 : 1 - Math.exp(-dt * 3.3)
    snow = mix(snow, +(season === 3), blend)
    uniforms.uSnow.value = snow
    const base = S[season]
    for (const key in day) {
      const c = uniforms['p' + key].value
      c.copy(base[key])
        .lerp(S[4][key], sunset * (key === 'haze' || key === 'low' || key === 'high' ? 0.84 : 0.45))
        .lerp(S[5][key], 1 - daylightRatio)
    }
    ray.position.copy(uniforms.uSun.value)
    ray.position.x -= 0.46
    ray.position.y += 0.35
    ray.intensity = mix(0.68, 2.08, daylightRatio)
    ray.color.copy(uniforms.pbright.value).convertSRGBToLinear()
    clockLight.intensity = mix(0.59, 1.74, daylightRatio)
    clockLight.color.copy(uniforms.pcloud.value).convertSRGBToLinear()
    fog.color.copy(uniforms.phaze.value).convertSRGBToLinear()
    currentSeason = season
    prevHour = hour
  }
  update(0, 0, settings)
  return { uniforms, clockLight, ray, fog, update, dispose: () => brush.dispose() }
}

export const common = `
uniform vec3 phigh, plow, phaze, pcloud, pdeep, pbark, pjade, pmoss, pgold, plake, pbright, porb;
uniform vec3 uSun;
uniform vec4 uRider;
uniform vec2 uHeading;
uniform float uClock, uDay, uSeason, uSnow, uDusk, uMirror, uPixel;
uniform sampler2D uBrush;
float sat(float x){return clamp(x,0.,1.);}
float paperGrain(vec2 z){
  return fract(52.982*fract(dot(z,vec2(.06711056,.00583715))))-.5;
}
#define grain() paperGrain(gl_FragCoord.xy)
vec3 washout(vec3 col,vec3 p,float d){
  float layer=exp(-max(0.,p.y)*.026);
  float bank = (d-7.)*(.0020+.0037*layer)*(.51+.84*smoothstep(10.,250.,d));
  float veil = 1.-exp(-max(bank,0.));
  vec3 air = mix(phaze,plow,.24*layer);
  vec3 washed=mix(col,air,min(.967,veil));
  if(cameraPosition.y>46.){
    float aerial=smoothstep(46.,129.,cameraPosition.y)*smoothstep(48.,199.,d);
    float deck=1.-smoothstep(23.,76.,p.y+5.*sin(p.x*.031));
    washed=mix(washed,mix(phaze,pcloud,.52),deck*aerial*.7);
  }
  return washed;
}
`

export const positionVertex = `
varying vec3 wp;
void main(){
  wp = position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`

export function skyScene(scene, uniforms, world, high) {
  const sky = new T.Mesh(
    new T.SphereGeometry(1650, 32, 18),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms,
      vertexShader: `
        varying vec3 vDirection;
        void main(){
          vDirection = position;
          gl_Position=projectionMatrix * vec4(mat3(viewMatrix)*position,1.);
        }
      `,
      fragmentShader:
        common +
        `
        varying vec3 vDirection;
        void main(){
          vec3 D = normalize(vDirection);
          float altitude = max(.0,D.y);
          float rim = pow(1.-sat(altitude*1.04),2.2);
          vec3 sky = mix(phigh,plow,rim);
          vec3 eyeD=mat3(viewMatrix)*D, eyeSun=mat3(viewMatrix)*uSun;
          float circle=eyeSun.z<-.1?distance(eyeD.xy/eyeD.z,eyeSun.xy/eyeSun.z):5.;
          vec3 halo=mix(vec3(.57,.83,1.),mix(vec3(1.,.865,.56),vec3(1.,.52,.21),uDusk),uDay);
          float glow = exp(-3.4*circle);
          sky = mix(sky,halo,glow*.49);
          float r=mix(.078,.073,uDay);
          float disk = 1.-smoothstep(r-.0015,r+.0005,circle);
          float ring = 1.-smoothstep(.00034,.00112,abs(circle-r*1.18));
          vec3 disc = mix(porb,pbright,.06+.42*sat((uSun.y-D.y)/r+.36));
          float lunar = texture2D(uBrush,D.xy*6.24).a;
          disc*=1.-.16*smoothstep(.38,.73,lunar)*(1.-uDay);
          sky+=halo*(.27*exp(-11.*circle)+.065*exp(-2.8*circle));
          sky=mix(sky,disc,disk);
          sky=mix(sky,pbright,.45*ring);
          vec2 uv=D.xz/(max(.045,altitude+.023));
          vec4 cum = texture2D(uBrush,uv*.069 + vec2(uClock*.001,0));
          vec4 wisp = texture2D(uBrush,uv*.17 + vec2(uClock*.0019,.061));
          float cloud = smoothstep(.405,.72,cum.a*.68+wisp.r*.32);
          cloud *= smoothstep(.01,.14,altitude);
          cloud *= (.72+.28*wisp.g)*mix(.43,.9,uDay);
          vec2 inkLayer=vec2(.22*D.x+.11*D.z,altitude*2.6);
          float streak=texture2D(uBrush,inkLayer+uClock*.001).r;
          cloud = cloud*(1.-disk*.91)+smoothstep(.51,.72,streak)*.25*smoothstep(.04,.21,D.y);
          sky=mix(sky,pcloud,cloud);
          sky+=vec3(grain()*.024);
          gl_FragColor=vec4(sky,1.);
        }
      `,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -20
  scene.add(sky)

  // Four distant ridgelines move in parallax beyond the playable mountains.
  const rng = random(0x65abd ^ world.seed),
    n = noiseTable(33 + (world.seed >>> 0))
  const vertex = [],
    index = []
  let v = 0
  for (let layer = 0; layer < 4; layer++) {
    const radius = 695 + layer * 228,
      count = high ? 1024 : 512
    for (let j = 0; j <= count; j++) {
      const a = (TAU * j) / count
      const x = Math.cos(a),
        z = Math.sin(a),
        q = layer * 25
      const alt =
        0.024 +
        0.009 * layer +
        0.06 * Math.abs(n(6 * x, 6 * z + q) - 0.48) * 1.8 +
        0.12 * Math.pow(n(x * 17, z * 17 + q), 1.75) +
        0.049 * n(57 * x, 57 * z + q) +
        0.021 * n(x * 141, z * 141 + q)
      const limit = x > -0.55 && x < 0.1 && z < 0 ? 1 - 0.35 * smooth(1 - Math.abs(x + 0.23) / 0.33) : 1
      vertex.push(x * radius, alt * radius * limit, z * radius, x * radius, -90, z * radius)
      if (j) index.push(v - 2, v - 1, v, v, v - 1, v + 1)
      v += 2
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertex, 3))
  geo.setIndex(index)
  const mt = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: positionVertex,
    fragmentShader:
      common +
      `
    varying vec3 wp;
    void main(){
      float radius=length(wp.xz);
        float depth=smoothstep(515.,1550.,radius);
      float light=texture2D(uBrush,wp.xz*.0067+wp.y*.00064).r;
        vec3 c=mix(pjade,phaze,.4+depth*.46+.2*light);
        float air = smoothstep(-15.,.194*radius,wp.y);
        c=mix(mix(phaze,plow,.09+.52*depth),c,air*.91);
        c=mix(c,plow,.14*depth+.18*smoothstep(75.,143.,cameraPosition.y));
      c+=grain()*.017;
      gl_FragColor=vec4(c,1.);
    }
  `,
  })
  const distance = new T.Mesh(geo, mt)
  distance.renderOrder = -15
  scene.add(distance)

  const starField = []
  for (let i = 0; i < (high ? 1400 : 600) + Math.min(900, world.knownStars || 0); i++) {
    const a = rng() * TAU,
      b = rng() * 0.98,
      r = 1530 * Math.sqrt(1 - b * b)
    starField.push(Math.cos(a) * r, b * 1530, Math.sin(a) * r)
  }
  const sg = new T.BufferGeometry()
  sg.setAttribute('position', new T.Float32BufferAttribute(starField, 3))
  const stars = new T.Points(
    sg,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader:
        common +
        `
      varying float v;
      void main(){
        vec3 ray=normalize(position);
        float star=fract(dot(ray,vec3(1241.,371.21,1103.)));
        v = (1.-uDay)*smoothstep(.06,.33,ray.y) * smoothstep(.075,.085,length(ray-uSun));
        v*=.64+.28*sin(uClock*1.28+star*582.);
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_PointSize=uPixel*(1.+star*star*3.);
      }
    `,
      fragmentShader: `
      varying float v;
      void main(){
        float a=1.-smoothstep(.02,.49,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.91,.97,1.,v*a);
      }
    `,
    }),
  )
  stars.frustumCulled = false
  scene.add(stars)
  return {
    update: () => {
      stars.visible = uniforms.uDay.value < 0.96
    },
  }
}
