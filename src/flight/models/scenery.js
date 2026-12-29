import { Color, Group, InstancedMesh, Matrix4, Vector3 } from 'three'
import { daylight, painted, scalar } from './brush.js'
import { pagoda, house, gate, boat, bridge } from './architecture.js'
import { grove, branches, sprays, paintLeaves } from './woods.js'
import { leafAtlas } from './leaves.js'
import { courtyards } from './courtyards.js'

const canopy = [
  [0xdb7069, 0xffe5cc],
  [0x247055, 0x98c16f],
  [0xb32b19, 0xffc343],
  [0x8ca7b4, 0xf7fcff],
].map((row) => row.map((c) => new Color(c)))

const models = {
  pine: (v) => grove(true, v),
  maple: (v) => grove(false, v),
  pagoda: () => ({ ...pagoda(), far: pagoda(false).geometry }),
  house: () => ({ ...house(), far: house(false).geometry }),
  gate,
  boat,
  bridge,
}

const header = /* glsl */ `
  uniform vec3 uLight;
  uniform float uSnow, uSun, uClock;
`
const shader = /* glsl */ `
  float kind=ink.x;
  vec3 p=transformed, c=vColor.rgb;
  float phase=instanceMatrix[3].x*1.137+instanceMatrix[3].z*.72;
  float n=.5+.5*sin(phase);

  if (ink.z>.5) {
    float tilt=.017*sin(phase+1.9*uClock);
    p.xy+=vec2(-p.y,p.x)*tilt;
    p.y+=.034*sin(phase*.74+1.34*uClock);
    if (kind==8.) p.z+=p.x*.118*sin(6.8*uClock-6.*p.x);
    if (kind==9.) p.z+=.22*(p.x-.33)*sin(uClock*1.35+phase)*(ink.y>0.?ink.y:step(.17,abs(p.x)));
  }
  if (kind==3.) c=mix(c,vec3(.87,.95,1.),uSnow*ink.y*.82);
  if (kind==4. || kind==5.) {
    float flicker=.042*sin(phase+uClock*3.2)+.016*cos(uClock*4.48+phase);
    float light=.73+.14*n+.231*sin(phase+p.y*.961)+flicker;
    vec3 glow=kind==5.?vec3(1.,.285,.037):vec3(1.,.482,.126);
    vec3 lit=kind==5.?glow*(.829+c.r*.569+flicker):glow*light;
    c=mix(c*uLight*(.771+.118*n),lit,1.-uSun*(kind==5.?.66:.958));
  } else c*=uLight;
  vColor.rgb=c;
  transformed=p;
`

// Keep the larger boughs in both levels. Only the short twigs and smallest
// petal sprays appear when the camera comes close to a tree.
function tiers(root, model, material, name) {
  const count = model.transforms.length
  const near = new InstancedMesh(model.geometry, material, count)
  const far = model.far ? new InstancedMesh(model.far, material, count) : null
  near.name = name + ' (near)'
  if (far) far.name = name + ' (far)'
  const layers = far ? [near, far] : [near]
  for (const layer of layers) {
    layer.frustumCulled = false
    root.add(layer)
  }
  const margin = name.startsWith('bridge') ? 85 : 32
  const last = new Uint8Array(count).fill(255)
  return {
    update(camera, proximity, direction) {
      let dirty = false
      for (let i = 0; i < count; i++) {
        const e = model.transforms[i].elements
        const p = camera?.position
        const x = p ? e[12] - p.x : 0,
          y = p ? e[13] - p.y : 0,
          z = p ? e[14] - p.z : 0
        const d2 = x * x + y * y + z * z
        const threshold = proximity + (last[i] === 1 ? 5 : 0)
        // A horizontal half-plane covers both the eye and its water reflection,
        // including oblique views and the overlapping tiles of a 4K capture.
        const behind = x * direction.x + z * direction.z < -margin
        const lod = behind || d2 > 476 * 476 ? 0 : !far || d2 < threshold * threshold ? 1 : 2
        if (last[i] !== lod) {
          last[i] = lod
          dirty = true
        }
      }
      if (!dirty) return
      for (const layer of layers) layer.count = 0
      for (let i = 0; i < count; i++) {
        if (last[i] === 0) continue
        const mesh = last[i] === 1 ? near : far
        mesh.setMatrixAt(mesh.count++, model.transforms[i])
      }
      for (const layer of layers) {
        layer.visible = layer.count > 0
        layer.instanceMatrix.needsUpdate = true
      }
    },
  }
}

export function createScenery({ placements, settings, camera, land }) {
  const root = new Group()
  root.name = 'River banks'
  const uniforms = {
    uLight: scalar(new Color()),
    uSnow: scalar(0),
    uSun: scalar(1),
    uClock: scalar(0),
    uLeavesA: scalar(new Color()),
    uLeavesB: scalar(new Color()),
    uLeaves: scalar(leafAtlas(settings.quality === 'low')),
    uLeafRange: scalar(98),
  }
  const material = painted('River town inks', uniforms, header, shader)
  const foliage = painted('Dappled boughs', uniforms, branches, sprays, paintLeaves)
  const levels = []
  const batches = new Map()
  const matrix = new Matrix4()
  const size = new Vector3()
  for (const item of placements) {
    const { kind, x = 0, y = 0, z = 0, height, yaw = 0, width } = item
    if (!Object.hasOwn(models, kind)) continue
    const tree = kind === 'pine' || kind === 'maple'
    const variant = tree ? Math.floor(Math.abs(x * 19 + z * 7)) % 3 : 0
    const key = kind + variant
    if (!batches.has(key)) batches.set(key, { ...models[kind](variant), transforms: [] })
    const model = batches.get(key)
    const ratio = height / model.height
    size.set(width && model.width ? width / model.width : ratio, ratio, ratio)
    matrix.makeRotationY(yaw).scale(size).setPosition(x, y, z)
    model.transforms.push(matrix.clone())
  }
  for (const [name, model] of batches) {
    const tree = name.startsWith('pine') || name.startsWith('maple')
    const range = tree ? 98 : name.startsWith('pagoda') ? 181 : 137
    levels.push({ layer: tiers(root, model, tree ? foliage : material, name), range })
  }
  batches.clear()
  const ground =
    land && courtyards(root, land, placements, uniforms, material, foliage, settings.quality !== 'low')

  const direction = new Vector3()
  let started = false
  function update(dt, t, opt = settings, view = camera) {
    if (view?.quaternion) direction.set(0, 0, -1).applyQuaternion(view.quaternion)
    const rangeScale = opt.quality === 'low' ? 0.62 : 1
    for (const { layer, range } of levels) layer.update(view, range * rangeScale, direction)
    uniforms.uLeafRange.value = 98 * rangeScale
    const { hour = 12, season = 0, reducedMotion = false } = opt
    const day = daylight(hour)
    const fade = !started || reducedMotion ? 1 : 1 - Math.exp(-dt * 3.3)
    const snow = season === 3 ? 1 : 0
    uniforms.uSun.value = day
    uniforms.uClock.value = reducedMotion ? 0 : t
    uniforms.uLight.value.setRGB(0.083 + day * 0.948, 0.164 + day * 0.824, 0.27 + day * 0.65)
    uniforms.uSnow.value += (snow - uniforms.uSnow.value) * fade
    uniforms.uLeavesA.value.lerp(canopy[season][0], fade)
    uniforms.uLeavesB.value.lerp(canopy[season][1], fade)
    started = true
  }

  function dispose() {
    for (const mesh of root.children) {
      mesh.dispose?.()
      mesh.geometry.dispose()
    }
    ground?.dispose()
    uniforms.uLeaves.value.dispose()
    foliage.dispose()
    material.dispose()
    root.clear()
  }
  update(0, 0, settings)
  return { root, update, dispose }
}
