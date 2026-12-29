import { by, t, l, daysLabel, fmt, countLabel } from './i18n.js'
import { periodKey } from './period.js'
import { icon } from './icons.js'
import { clamp } from './world.js'
import { save, imageBlob } from './output.js'

const titles = {
  river: '江上清风',
  summit: '云桥飞渡',
  gorge: '空谷飞泉',
  hall: '松间听雨',
  gate: '山门初晴',
  town: '水村灯影',
  pavilion: '柳岸归舟',
  quiet: '空山无声',
}
export class Viewer {
  constructor(settings, toast, returnToPaint, hideUI) {
    this.opts = settings
    this.toast = toast
    this.ended = returnToPaint
    this.hideUI = hideUI
    this.keys = new Set()
    this.axis = { x: 0, y: 0 }
    this.elapsed = 0
    this.ticket = 0
    this.flight = null
    this.loading = false
    this.manual = false
    this.boost = false
    this.paused = false
    this.bind()
  }
  get active() {
    return Boolean(this.flight)
  }
  async launch(world, idx = 0) {
    if (this.active || this.loading) return
    this.world = world
    this.loading = true
    const ticket = ++this.ticket
    by('loading').hidden = false
    by('clock').hidden = true
    const canvas = document.createElement('canvas')
    const container = by('sky')
    container.replaceChildren(canvas)
    container.hidden = false
    try {
      const { createFlight } = await import('./scroll/index.js')
      if (ticket !== this.ticket) return
      const app = await createFlight({
        canvas,
        world,
        settings: this.opts,
        onFocus: (i) => {
          this.focus = i
          this.lastUpdate = -1
        },
        onError: (err) => {
          if (ticket === this.ticket) this.fail(err)
        },
      })
      if (ticket !== this.ticket) {
        app.dispose()
        return
      }
      this.flight = app
      this.elapsed = 0
      this.lastUpdate = -1
      by('app').classList.add('flying')
      by('chapter').hidden =
        by('fmode').hidden =
        by('flightbar').hidden =
        by('steer').hidden =
        by('boost').hidden =
          false
      by('painting').hidden = true
      by('fprev').disabled = by('fnext').disabled = world.peaks.length <= 1
      this.resize()
      this.control(false)
      this.pause(false)
      this.flight.jumpTo(idx)
      this.step(0)
      if (ticket !== this.ticket) return
      if (document.activeElement?.matches('button:focus-visible'))
        by('land').focus({ preventScroll: true })
      if (!matchMedia('(pointer:coarse)').matches) this.toast(t('intro'), 2200)
    } catch (e) {
      if (ticket === this.ticket) this.fail(e)
    } finally {
      if (ticket === this.ticket) {
        this.loading = false
        by('loading').hidden = true
      }
    }
  }
  fail(error) {
    console.error('Flight', error)
    this.leave()
    this.toast(t('unsupported'), 6000)
  }
  leave() {
    if (!this.flight && !this.loading) return
    this.ticket++
    this.loading = false
    this.paused = false
    const app = this.flight
    this.flight = null
    this.release()
    app?.dispose()
    this.hideUI(false)
    by('sky').replaceChildren()
    by('app').classList.remove('flying')
    by('painting').hidden = false
    for (const id of [
      'chapter',
      'flightbar',
      'fmode',
      'steer',
      'boost',
      'sky',
      'clock',
      'loading',
      'toast',
    ])
      by(id).hidden = true
    by(by('app').classList.contains('reviewing') ? 'more' : 'fly').focus({ preventScroll: true })
    this.ended(this.focus ?? 0)
  }
  resize() {
    this.flight?.resize(by('sky').clientWidth, by('sky').clientHeight, devicePixelRatio)
  }
  control(manual) {
    this.manual = manual
    this.flight?.setAuto(!manual)
    by('flightMode').textContent = t(manual ? 'manual' : 'automatic')
    by('auto').setAttribute('aria-pressed', String(!manual))
  }
  pause(v) {
    this.paused = v
    by('fPause').innerHTML = icon(v ? 'play' : 'pause')
    by('fPause').title = t(v ? 'goOn' : 'pause')
    by('fPause').setAttribute('aria-label', by('fPause').title)
    if (v) this.release()
  }
  release() {
    this.keys.clear()
    this.boost = false
    this.axis.x = this.axis.y = 0
    this.pointer = null
    by('knob').style.transform = ''
  }
  step(dt) {
    if (!this.flight) return 0
    const pressed = (...names) => (names.some((k) => this.keys.has(k)) ? 1 : 0)
    const x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + this.axis.x
    const y = pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown') + this.axis.y
    this.flight.setInput({
      x: clamp(x, -1, 1),
      y: clamp(y, -1, 1),
      boost: this.boost || pressed('ShiftLeft', 'ShiftRight'),
    })
    if (this.manual === false && (x || y)) this.control(true)
    const moving = !this.paused && !by('dialog').open
    const advance = moving ? dt : 0
    this.elapsed += advance
    try {
      this.flight.update(advance, this.elapsed, this.opts)
      const s = this.flight.getStatus()
      if (this.elapsed - this.lastUpdate > 0.17 || advance === 0) {
        this.lastUpdate = this.elapsed
        const p = this.world.peaks[s.focus] || this.world.peaks[0]
        if (by('sceneTitle').textContent !== titles[s.kind]) {
          by('sceneTitle').textContent = titles[s.kind]
          by('sceneMark').textContent = '春夏秋冬'[this.opts.season] + '卷'
        }
        if (by('sceneMark').textContent[0] !== '春夏秋冬'[this.opts.season])
          by('sceneMark').textContent = '春夏秋冬'[this.opts.season] + '卷'
        by('flightFocus').textContent = this.world.empty
          ? l('空山', 'Quiet valley')
          : daysLabel(p.from, p.to) + ' · ' + fmt(p.value)
        by('meters').textContent =
          (this.world.empty ? '' : s.focus + 1 + ' / ' + s.total + '  ·  ') +
          Math.round(s.altitude) +
          ' m  ·  ' +
          Math.round(s.speed) +
          ' m/s'
      }
      return moving ? s.speed : 0
    } catch (e) {
      this.fail(e)
      return 0
    }
  }
  jump(j) {
    if (!this.flight || this.world.peaks.length <= 1) return
    this.flight.jumpTo(this.focus + j)
    this.lastUpdate = -1
    this.step(0)
  }
  async photo() {
    if (!this.flight || this.saving) return
    let still
    this.saving = true
    by('photo').disabled = true
    try {
      const canvas = by('sky').firstElementChild
      this.step(0)
      let shot = canvas
      if (
        this.opts.quality === 'high' &&
        this.flight?.renderStill &&
        matchMedia('(pointer:fine)').matches
      ) {
        const ratio = Math.min(
          3840 / Math.max(canvas.width, canvas.height),
          Math.sqrt(8800000 / (canvas.width * canvas.height)),
        )
        try {
          shot = this.flight.renderStill(
            Math.round(canvas.width * ratio),
            Math.round(canvas.height * ratio),
          )
        } catch {
          this.step(0)
        }
      }
      if (shot !== canvas) still = shot
      const png = await imageBlob(shot)
      save(png, 'GitInk-' + this.world.login + '-flight-' + periodKey(this.world) + '.png')
      this.toast(t('captured'))
    } catch {
      this.toast(t('fail'))
    } finally {
      if (still) still.width = still.height = 1
      this.saving = false
      by('photo').disabled = false
    }
  }
  bind() {
    by('land').onclick = () => this.leave()
    by('auto').onclick = () => {
      this.release()
      this.control(!this.manual)
    }
    by('fPause').onclick = () => this.pause(!this.paused)
    by('fprev').onclick = () => this.jump(-1)
    by('fnext').onclick = () => this.jump(1)
    by('photo').onclick = () => this.photo()
    window.addEventListener('blur', () => this.release())
    const move = (e) => {
      if (!this.active || this.pointer?.id !== e.pointerId) return
      const dx = (e.clientX - this.pointer.x) / this.pointer.r
      const dy = (this.pointer.y - e.clientY) / this.pointer.r
      const len = Math.max(1, Math.hypot(dx, dy))
      this.axis = { x: dx / len, y: dy / len }
      by('knob').style.transform = 'translate(' + this.axis.x * 26 + 'px,' + -this.axis.y * 26 + 'px)'
    }
    for (const node of [by('steer'), by('sky')]) {
      node.onpointerdown = (e) => {
        if (this.pointer || !this.active || this.paused) return
        const stick = node === by('steer'),
          b = node.getBoundingClientRect()
        node.setPointerCapture(e.pointerId)
        this.pointer = {
          id: e.pointerId,
          x: stick ? b.x + b.width / 2 : e.clientX,
          y: stick ? b.y + b.height / 2 : e.clientY,
          r: stick ? b.width * 0.34 : 64,
        }
        move(e)
      }
      node.onpointermove = move
      node.onlostpointercapture =
        node.onpointerup =
        node.onpointercancel =
          (e) => {
            if (this.pointer?.id === e.pointerId) {
              this.pointer = null
              this.axis = { x: 0, y: 0 }
              by('knob').style.transform = ''
            }
          }
    }
    const boost = by('boost')
    boost.onpointerdown = (e) => {
      boost.setPointerCapture(e.pointerId)
      this.boost = true
    }
    boost.onlostpointercapture = boost.onpointercancel = boost.onpointerup = () => (this.boost = false)
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
  }
  key(e) {
    if (e.code === 'Escape') {
      this.leave()
      return
    }
    if (!this.flight) return
    if (
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'ShiftLeft',
        'ShiftRight',
      ].includes(e.code)
    ) {
      e.preventDefault()
      this.keys.add(e.code)
      return
    }
    if (e.repeat) return
    if (e.code === 'Space') {
      e.preventDefault()
      this.pause(!this.paused)
    }
    if (e.code === 'KeyC') this.photo()
    if (e.code === 'KeyR') {
      this.release()
      this.control(!this.manual)
    }
    if (e.code === 'BracketLeft') this.jump(-1)
    if (e.code === 'BracketRight') this.jump(1)
  }
}
