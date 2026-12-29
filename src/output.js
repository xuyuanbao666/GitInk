import { by, l, t, fmt, seasons, language } from './i18n.js'
import { cardSvg } from './art/card.js'
import { animate, inscription } from './art/motion.js'
import { paint, surface } from './art/studio.js'
import { layout } from './art/landscape.js'
import { clamp } from './world.js'
export const homepage = 'https://xuyuanbao666.github.io/GitInk/'
export const codebase = 'https://github.com/xuyuanbao666/GitInk'
const stem = (world) => 'GitInk-' + world.login + '-' + world.year
export const imageBlob = (canvas, type = 'image/png') =>
  new Promise((ok, no) =>
    canvas.toBlob((blob) => (blob ? ok(blob) : no(new Error('Failed to encode image'))), type, 0.95),
  )
export function save(blob, name) {
  const a = document.createElement('a'),
    link = URL.createObjectURL(blob)
  a.href = link
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(link), 60000)
}
export function shareURL(world, settings, flight = false) {
  const url = new URL(homepage)
  url.search = new URLSearchParams({
    user: world.login,
    year: world.year,
    season: seasons[settings.season],
    hour: settings.hour.toFixed(1),
    lang: language(),
  })
  if (settings.style === 'mineral') url.searchParams.set('style', 'mineral')
  if (flight) url.searchParams.set('fly', '1')
  return url.href
}
export function snippets(world, settings, local) {
  const md =
    '[![GitInk · ' +
    world.login +
    '](./gitink.svg)](' +
    (local ? homepage : shareURL(world, settings)) +
    ')'
  const yaml = `name: GitInk
on:
  workflow_dispatch:
  schedule:
    - cron: '23 1 * * *'
permissions:
  contents: write
concurrency: gitink-profile
jobs:
  paint:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: xuyuanbao666/GitInk@v2.0.0
        with:
          user: '${world.login}'
          year: '${world.year}'
          style: ${settings.style === 'mineral' ? 'mineral' : 'ink'}
          season: ${seasons[settings.season]}
          hour: '${settings.hour.toFixed(1)}'
          output: gitink.svg
          token: \${{ github.token }}
      - name: Refresh landscape
        run: |
          git add -- gitink.svg
          if git diff --cached --quiet -- gitink.svg; then exit 0; fi
          git config user.name 'github-actions[bot]'
          git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
          git commit -m 'Refresh GitInk landscape' -- gitink.svg
          git push`
  return { md, yaml }
}
function aborted(signal) {
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
}
export async function artwork(world, settings, format, signal, report) {
  if (format === 'film') return movie(world, settings, signal, report)
  const [w, h] = { wall: [3840, 2160], poster: [1440, 2560], card: [1600, 640] }[format]
  report(0.09)
  await document.fonts.ready
  const src = await paint(world, settings, w, h)
  try {
    aborted(signal)
    report(0.68)
    const canvas = surface(w, h),
      ctx = canvas.getContext('2d')
    animate(ctx, src, world, settings, layout(world, w / h), 0)
    if (format === 'poster') {
      const { portrait } = await import('./art/portrait.js')
      portrait(
        ctx,
        world,
        settings,
        settings.imported ? '' : shareURL(world, settings, true),
        language() === 'zh',
      )
    } else if (format === 'card') inscription(ctx, w, h, world, settings)
    let blob = await imageBlob(canvas)
    let name = stem(world) + '-' + format + '.png'
    if (format === 'card') {
      const svg = cardSvg({ world, settings, width: w, height: h, png: canvas.toDataURL('image/png') })
      blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
      name = 'gitink.svg'
    }
    aborted(signal)
    report(1)
    return { blob, name }
  } finally {
    src.close?.()
  }
}
export function videoType() {
  if (!HTMLCanvasElement.prototype.captureStream || !window.MediaRecorder) return ''
  return (
    [
      'video/mp4;codecs=avc1.4D4028',
      'video/mp4;codecs=avc1.42E01F',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/mp4',
      'video/webm',
    ].find((m) => MediaRecorder.isTypeSupported(m)) || ''
  )
}
async function movie(world, settings, signal, report) {
  const type = videoType()
  if (!type) throw new Error('notSupported')
  const w = 1280,
    h = 720,
    duration = 16,
    canvas = surface(w, h),
    ctx = canvas.getContext('2d', { alpha: false })
  const scratch = surface(w, h),
    paintCtx = scratch.getContext('2d', { alpha: false }),
    g = layout(world, w / h)
  const incoming = surface(w, h),
    incomingCtx = incoming.getContext('2d', { alpha: false })
  const cuts = [],
    chunks = []
  let recorder, stream
  try {
    await document.fonts.ready
    for (const [index, hour] of [6.3, 11.6, 16.8, 22].entries()) {
      aborted(signal)
      const params = { ...settings, season: index, hour }
      const image = await paint(world, params, w, h)
      cuts.push({ params, image })
      report((index + 1) * 0.04)
    }
    const frame = (seconds) => {
      const pos = clamp(seconds / duration, 0, 0.999999),
        idx = Math.floor(pos * 4),
        cut = cuts[idx],
        next = cuts[Math.min(idx + 1, 3)]
      const d = clamp((pos * 4 - idx - 0.7) / 0.3),
        blend = d * d * (3 - 2 * d)
      const z = 1.012 + Math.sin(pos * Math.PI) * 0.072
      animate(paintCtx, cut.image, world, cut.params, g, seconds)
      if (blend > 0 && idx < 3) {
        animate(incomingCtx, next.image, world, next.params, g, seconds)
        paintCtx.globalAlpha = blend
        paintCtx.drawImage(incoming, 0, 0)
        paintCtx.globalAlpha = 1
      }
      ctx.save()
      ctx.translate(w * (1 - z) * (0.34 + 0.32 * pos), h * (1 - z) * 0.54)
      ctx.scale(z, z)
      ctx.drawImage(scratch, 0, 0)
      ctx.restore()
      const fade = ctx.createLinearGradient(0, h * 0.76, 0, h)
      fade.addColorStop(0, '#071b2200')
      fade.addColorStop(1, '#051c25ea')
      ctx.fillStyle = fade
      ctx.fillRect(0, h * 0.76, w, h * 0.24)
      inscription(ctx, w, h, world, cut.params, { title: true, signature: false })
      ctx.fillStyle = '#fcf0d5'
      ctx.textAlign = 'left'
      ctx.font = '600 38px Cormorant, Georgia, serif'
      ctx.fillText('@' + world.login, 52, h - 58, 490)
      const seasonTotal = world.months.slice(idx * 3, idx * 3 + 3).reduce((a, b) => a + b, 0)
      ctx.font = '600 26px Cormorant, Georgia, serif'
      ctx.textAlign = 'right'
      ctx.fillText(
        world.year +
          '   /   ' +
          (seconds < 13.45 ? 'Q' + (idx + 1) + '   ·   ' + fmt(seasonTotal) : fmt(world.total)) +
          ' contributions',
        w - 52,
        h - 55,
      )
      for (let j = 0; j < 12; j++) {
        ctx.fillStyle = j <= Math.floor(pos * 12) ? '#eac17d' : '#dceac955'
        ctx.fillRect(
          52 + 98 * j,
          h - 31,
          93,
          2 + 8 * Math.sqrt(world.months[j] / Math.max(...world.months, 1)),
        )
      }
      if (seconds < 0.36) {
        ctx.fillStyle = 'rgba(247,236,207,' + (1 - seconds / 0.36) + ')'
        ctx.fillRect(0, 0, w, h)
      }
    }
    aborted(signal)
    frame(0)
    stream = canvas.captureStream(30)
    recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6800000 })
    const blob = await new Promise((resolve, reject) => {
      let raf,
        finished = false
      const cancel = () => {
        finished = true
        cancelAnimationFrame(raf)
        if (recorder.state !== 'inactive') recorder.stop()
        reject(new DOMException('Cancelled', 'AbortError'))
      }
      signal.addEventListener('abort', cancel, { once: true })
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onerror = (e) => {
        cancelAnimationFrame(raf)
        reject(e.error || new Error('Record failed'))
      }
      recorder.onstop = () => {
        signal.removeEventListener('abort', cancel)
        if (!finished) resolve(new Blob(chunks, { type: type.split(';')[0] }))
      }
      recorder.start()
      const start = performance.now()
      let last = -1
      function loop(now) {
        const time = Math.max(0, (now - start) / 1000)
        if (time - last > 0.031 || time >= duration) {
          frame(Math.min(duration, time))
          report(0.16 + 0.84 * clamp(time / duration))
          last = time
        }
        if (time < duration) raf = requestAnimationFrame(loop)
        else if (recorder.state === 'recording') recorder.stop()
      }
      raf = requestAnimationFrame(loop)
    })
    if (!blob.size) throw new Error('Recording empty')
    return { blob, name: stem(world) + '-seasons.' + (type.includes('mp4') ? 'mp4' : 'webm') }
  } finally {
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    stream?.getTracks().forEach((track) => track.stop())
    cuts.forEach((c) => c.image.close?.())
  }
}
