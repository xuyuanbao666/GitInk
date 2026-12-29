import * as T from 'three'
import { createLand, cap } from './land.js'
import { pigments, skyScene } from './pigment.js'
import { terrain, woodedSlopes, lakeSurface, outerRidges } from './relief.js'
import { createScenery, createRider } from './models.js'
import { createPilot } from './pilot.js'
import { waterfalls, mountainMist, lanterns } from './veils.js'
import { cranes, driftingLeaves, slipstream } from './living.js'
import { riverBanks } from './banks.js'

const yieldUI = () => globalThis.scheduler?.yield?.() ?? new Promise((resolve) => setTimeout(resolve, 0))

export async function createFlight({ canvas, world, settings, onFocus, onError }) {
  let high = settings.quality !== 'low'
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: high,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = Boolean(
    info &&
    /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(
      gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    ),
  )
  if (software) high = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(55, 1, 0.23, 2100)
  camera.layers.enable(1)
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.NoToneMapping
  renderer.setPixelRatio(1)
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    const reason =
      gl.getProgramInfoLog(program) || gl.getShaderInfoLog(vertex) || gl.getShaderInfoLog(fragment)
    throw new Error('Unable to compile the mountain shaders. ' + reason)
  }
  let disposed = false
  const onLost = (event) => {
    event.preventDefault()
    if (!disposed) onError?.(new Error('WebGL context lost'))
  }
  canvas.addEventListener('webglcontextlost', onLost)
  const cleanup = []
  function track(object) {
    if (object.dispose) cleanup.push(() => object.dispose())
    return object
  }
  function dispose() {
    if (disposed) return
    disposed = true
    canvas.removeEventListener('webglcontextlost', onLost)
    const materials = new Set(),
      geometries = new Set()
    scene.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry)
      if (obj.material) for (const m of [].concat(obj.material)) materials.add(m)
    })
    for (const fn of cleanup.reverse()) fn()
    for (const geo of geometries) geo.dispose()
    for (const m of materials) m.dispose()
    scene.clear()
    renderer.dispose()
    if (!renderer.getContext().isContextLost() && renderer.extensions.has('WEBGL_lose_context'))
      renderer.forceContextLoss()
  }
  try {
    const land = createLand(world, high)
    await yieldUI()
    const paint = track(pigments(settings)),
      { uniforms } = paint
    scene.add(paint.clockLight, paint.ray)
    scene.fog = paint.fog
    const sky = skyScene(scene, uniforms, world, high)
    terrain(scene, land, uniforms)
    outerRidges(scene, uniforms, world, high)
    riverBanks(scene, land, uniforms, world, high)
    track(woodedSlopes(scene, land, uniforms, world, high))
    const water = track(lakeSurface(scene, land, uniforms, high))
    waterfalls(scene, land, uniforms, high)
    const mist = mountainMist(scene, uniforms, world, high)
    lanterns(scene, land, uniforms, world)
    cranes(scene, uniforms, world, high)
    const leaves = driftingLeaves(scene, uniforms, world, high)
    const gust = slipstream(scene, uniforms, high)
    await yieldUI()
    const scenery = track(createScenery({ placements: land.placements, settings, camera, land }))
    const rider = track(createRider(settings))
    scene.add(scenery.root, rider.root)
    const pilot = createPilot(land, camera, rider.root, onFocus)
    function resize(width, height, dpr = 1) {
      if (disposed) return
      const w = Math.max(1, width),
        h = Math.max(1, height)
      const scale = Math.min(
        cap(dpr, 0.6, high ? 1.65 : 1.12),
        Math.sqrt((software ? 168000 : high ? 2450000 : 819200) / (w * h)),
      )
      renderer.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      water.resize(renderer.domElement.width, renderer.domElement.height)
      uniforms.uPixel.value = Math.max(0.56, canvas.height / 756)
    }
    function update(dt, elapsed, opt = settings) {
      if (disposed) return
      dt = cap(Number(dt) || 0, 0, 0.25)
      const t = Number(elapsed) || 0
      paint.update(dt, t, opt)
      sky.update()
      leaves.visible = !opt.reducedMotion
      const state = pilot.update(dt, t, opt)
      gust.visible = state.boost > 0.05 && !opt.reducedMotion
      const { x, y, z } = rider.root.position
      uniforms.uRider.value.set(x, y, z, state.boost)
      uniforms.uHeading.value.set(-Math.sin(rider.root.rotation.y), -Math.cos(rider.root.rotation.y))
      mist.update(camera)
      rider.update(dt, t, state)
      scenery.update(dt, t, opt, camera)
      water.draw(renderer, camera)
      renderer.render(scene, camera)
    }
    // Render a still without advancing time or moving the pilot. A fixed,
    // overlapping working tile avoids an enormous multisampled 4K framebuffer;
    // the overlap keeps particles whose centres fall just outside a tile.
    function renderStill(width, height) {
      if (
        !Number.isInteger(width) ||
        !Number.isInteger(height) ||
        Math.min(width, height) < 1 ||
        Math.max(width, height) > 4096 ||
        width * height > 9_000_000
      )
        throw new RangeError('Still must fit 4096 px per side and 9 megapixels')
      const context = renderer.getContext()
      if (disposed || context.isContextLost()) throw new Error('Flight is not available')
      const output = document.createElement('canvas')
      output.width = width
      output.height = height
      const ctx = output.getContext('2d', { alpha: false })
      if (!ctx) throw new Error('Unable to allocate image')
      const old = {
        width: canvas.width,
        height: canvas.height,
        aspect: camera.aspect,
        px: uniforms.uPixel.value,
      }
      const tw = Math.ceil(width / Math.ceil(width / 1920)),
        th = Math.ceil(height / Math.ceil(height / 1152))
      const pad = 96
      try {
        renderer.setSize(tw + 2 * pad, th + 2 * pad, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        uniforms.uPixel.value = height / 756
        water.resize(width, height, true)
        water.draw(renderer, camera)
        for (let y = 0; y < height; y += th)
          for (let x = 0; x < width; x += tw) {
            camera.setViewOffset(width, height, x - pad, y - pad, tw + 2 * pad, th + 2 * pad)
            renderer.render(scene, camera)
            ctx.drawImage(canvas, pad, pad, tw, th, x, y, tw, th)
          }
        if (context.isContextLost()) throw new Error('Image capture interrupted')
        return output
      } finally {
        camera.clearViewOffset()
        camera.aspect = old.aspect
        camera.updateProjectionMatrix()
        renderer.setSize(old.width, old.height, false)
        uniforms.uPixel.value = old.px
        water.resize(old.width, old.height)
        if (!context.isContextLost()) {
          water.draw(renderer, camera)
          renderer.render(scene, camera)
        }
      }
    }
    resize(
      canvas.clientWidth || canvas.width,
      canvas.clientHeight || canvas.height,
      window.devicePixelRatio || 1,
    )
    if (renderer.extensions.has('KHR_parallel_shader_compile'))
      await renderer.compileAsync(scene, camera)
    if (renderer.getContext().isContextLost()) throw new Error('WebGL context lost during loading')
    return { ...pilot, update, resize, renderStill: software ? null : renderStill, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
