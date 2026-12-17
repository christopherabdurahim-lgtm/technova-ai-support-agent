import { story } from './state'

/**
 * A synthesized ambient "engine": two detuned saws through a resonant low-pass,
 * plus filtered noise for air. Pitch and brightness follow scroll velocity.
 * Created lazily on the first user gesture; muted by default.
 */
class EngineAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private filter: BiquadFilterNode | null = null
  private oscs: OscillatorNode[] = []
  private raf = 0
  enabled = false

  private build() {
    const ctx = new AudioContext()
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 180
    filter.Q.value = 6
    filter.connect(master)
    for (const [f, d] of [[46, -6], [46.6, 7], [23, 0]] as const) {
      const o = ctx.createOscillator()
      o.type = f < 30 ? 'sine' : 'sawtooth'
      o.frequency.value = f
      o.detune.value = d
      const g = ctx.createGain()
      g.gain.value = f < 30 ? 0.5 : 0.18
      o.connect(g).connect(filter)
      o.start()
      this.oscs.push(o)
    }
    // air
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    noise.loop = true
    const nf = ctx.createBiquadFilter()
    nf.type = 'bandpass'
    nf.frequency.value = 500
    nf.Q.value = 0.6
    const ng = ctx.createGain()
    ng.gain.value = 0.025
    noise.connect(nf).connect(ng).connect(master)
    noise.start()
    this.ctx = ctx
    this.master = master
    this.filter = filter
  }

  private tick = () => {
    if (!this.ctx || !this.filter) return
    const v = Math.min(1, Math.abs(story.velocity) / 40)
    const t = this.ctx.currentTime
    this.filter.frequency.setTargetAtTime(160 + v * 900, t, 0.12)
    const rpm = 1 + v * 1.6
    this.oscs[0].frequency.setTargetAtTime(46 * rpm, t, 0.15)
    this.oscs[1].frequency.setTargetAtTime(46.6 * rpm, t, 0.15)
    this.raf = requestAnimationFrame(this.tick)
  }

  async toggle(on: boolean) {
    this.enabled = on
    if (on && !this.ctx) this.build()
    if (!this.ctx || !this.master) return
    if (on) {
      await this.ctx.resume()
      this.master.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.6)
      cancelAnimationFrame(this.raf)
      this.tick()
    } else {
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25)
      cancelAnimationFrame(this.raf)
    }
  }

  /** Short UI tick for hovers and clicks. */
  blip(freq = 1400) {
    if (!this.enabled || !this.ctx) return
    const o = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    o.frequency.value = freq
    o.type = 'triangle'
    g.gain.setValueAtTime(0.04, this.ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.08)
    o.connect(g).connect(this.ctx.destination)
    o.start()
    o.stop(this.ctx.currentTime + 0.1)
  }
}

export const audio = new EngineAudio()
