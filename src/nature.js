// No recordings. Band-limited noise layers respond to the environment and the airspeed.
export class Nature {
  async toggle() {
    if (!this.audio) {
      const a = (this.audio = new AudioContext())
      this.master = a.createGain()
      this.master.gain.value = 0
      this.master.connect(a.destination)
      const buffer = a.createBuffer(1, a.sampleRate * 6, a.sampleRate),
        samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
      const layer = (f, q, volume, pan) => {
        const s = a.createBufferSource(),
          filter = a.createBiquadFilter(),
          gain = a.createGain(),
          panner = a.createStereoPanner()
        filter.type = 'bandpass'
        filter.frequency.value = f
        filter.Q.value = q
        gain.gain.value = volume
        panner.pan.value = pan
        s.loop = true
        s.buffer = buffer
        s.connect(filter).connect(gain).connect(panner).connect(this.master)
        s.start(0, Math.random() * 5)
        return { filter, gain }
      }
      this.wind = layer(195, 0.68, 0.4, -0.2)
      this.river = layer(1320, 0.8, 0.08, 0.31)
      this.leaves = layer(3800, 1.8, 0.03, -0.48)
    }
    await this.audio.resume()
    this.active = !this.active
    this.master.gain.setTargetAtTime(this.active ? 0.34 : 0, this.audio.currentTime, 0.17)
    return this.active
  }
  update(t, season, speed) {
    const a = this.audio
    if (!a || !this.active || a.currentTime < (this.next || 0)) return
    const ts = a.currentTime
    this.next = ts + 0.15
    this.wind.filter.frequency.setTargetAtTime(177 + sin(t * 0.4) * 36 + speed * 4, ts, 0.35)
    this.wind.gain.gain.setTargetAtTime(0.25 + speed * 0.009 + 0.1 * sin(t * 0.58), ts, 0.25)
    this.river.gain.gain.setTargetAtTime(
      (0.077 + 0.033 * sin(t * 0.93)) * (season === 3 ? 0.51 : 1),
      ts,
      0.31,
    )
    this.leaves.gain.gain.setTargetAtTime(
      0.021 + 0.012 * sin(t * 0.8) + 0.018 * sin(t * 0.12) ** 2,
      ts,
      0.51,
    )
  }
}
const sin = Math.sin
