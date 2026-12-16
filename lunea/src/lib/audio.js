// Generated ambience: no audio files, everything is synthesised with Web Audio after a user gesture.
let ctx = null
let master = null
let ambience = null
let enabled = false

function ensure() {
  if (ctx) return ctx
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = 0
  const comp = ctx.createDynamicsCompressor()
  master.connect(comp).connect(ctx.destination)
  return ctx
}

function impulse(seconds = 4, decay = 3) {
  const rate = ctx.sampleRate
  const len = rate * seconds
  const buf = ctx.createBuffer(2, len, rate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
  }
  return buf
}

let reverb = null
function getReverb() {
  if (reverb) return reverb
  reverb = ctx.createConvolver()
  reverb.buffer = impulse(5, 2.6)
  const wet = ctx.createGain()
  wet.gain.value = 0.55
  reverb.connect(wet).connect(master)
  return reverb
}

function startAmbience() {
  if (ambience) return
  const verb = getReverb()
  const bus = ctx.createGain()
  bus.gain.value = 0.16
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 900
  lp.Q.value = 0.4
  bus.connect(lp)
  lp.connect(master)
  lp.connect(verb)
  // a slow, warm chord: D2 A2 D3 F#3 A3 (D major, open voicing)
  const freqs = [73.42, 110, 146.83, 185, 220, 277.18]
  const oscs = []
  freqs.forEach((f, i) => {
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator()
      o.type = i < 2 ? 'sine' : 'triangle'
      o.frequency.value = f
      o.detune.value = det + (Math.random() - 0.5) * 4
      const g = ctx.createGain()
      g.gain.value = i < 2 ? 0.22 : 0.07
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.03 + Math.random() * 0.07
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = g.gain.value * 0.8
      lfo.connect(lfoGain).connect(g.gain)
      o.connect(g).connect(bus)
      o.start()
      lfo.start()
      oscs.push(o, lfo)
    }
  })
  // filter breathing
  const flfo = ctx.createOscillator()
  flfo.frequency.value = 0.02
  const flg = ctx.createGain()
  flg.gain.value = 380
  flfo.connect(flg).connect(lp.frequency)
  flfo.start()
  oscs.push(flfo)
  ambience = { oscs, bus }
}

export function setSound(on) {
  if (!ensure()) return
  enabled = on
  if (on) {
    ctx.resume()
    startAmbience()
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(0.9, ctx.currentTime, 1.2)
  } else {
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.4)
  }
}

// Short crystalline cues.
export function sfx(kind) {
  if (!enabled || !ctx) return
  const now = ctx.currentTime
  const notes = { hover: [1760], select: [1318.5, 1975.5], door: [440, 659.25, 880], discover: [1046.5, 1318.5, 1568, 2093] }[kind] || [1200]
  const verb = getReverb()
  notes.forEach((f, i) => {
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.value = f
    const g = ctx.createGain()
    const t0 = now + i * (kind === 'discover' ? 0.09 : 0.05)
    const peak = kind === 'hover' ? 0.025 : 0.06
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(peak, t0 + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (kind === 'hover' ? 0.5 : 1.6))
    o.connect(g)
    g.connect(master)
    g.connect(verb)
    o.start(t0)
    o.stop(t0 + 1.8)
  })
}
