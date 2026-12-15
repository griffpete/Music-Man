import { BARS, BLUES_FORM, TEACHER, barDuration, bassRoot, hz } from '../music/theory.js'

const WALK = [0, 4, 7, 9]
const VOICING = [16, 22, 26, 31]

class Engine {
  get ctx() {
    if (!this.context) {
      this.context = new (window.AudioContext || window.webkitAudioContext)()
      const length = this.context.sampleRate
      this.noise = this.context.createBuffer(1, length, length)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    }
    if (this.context.state === 'suspended') this.context.resume()
    return this.context
  }

  get now() {
    return this.ctx.currentTime
  }

  open() {
    this.close()
    const ctx = this.ctx
    this.out = ctx.createGain()
    this.out.gain.value = 0.85
    this.compressor = ctx.createDynamicsCompressor()
    this.out.connect(this.compressor)
    this.compressor.connect(ctx.destination)
    this.sources = []
  }

  close() {
    ;(this.sources || []).forEach((source) => {
      try {
        source.stop()
      } catch {
        return
      }
    })
    if (this.out) {
      this.out.disconnect()
      this.compressor.disconnect()
    }
    this.out = null
    this.sources = []
  }

  decode(arrayBuffer) {
    return this.ctx.decodeAudioData(arrayBuffer)
  }

  tone(t, dur, freq, type, gain, cutoff) {
    const ctx = this.ctx
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const amp = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.linearRampToValueAtTime(gain, t + 0.012)
    amp.gain.exponentialRampToValueAtTime(0.0008, t + dur)
    osc.connect(filter)
    filter.connect(amp)
    amp.connect(this.out)
    osc.start(t)
    osc.stop(t + dur + 0.05)
  }

  drum(t, kind, level = 1) {
    const ctx = this.ctx
    const amp = ctx.createGain()
    amp.connect(this.out)
    if (kind === 'kick') {
      const osc = ctx.createOscillator()
      osc.frequency.setValueAtTime(130, t)
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.14)
      amp.gain.setValueAtTime(0.9 * level, t)
      amp.gain.exponentialRampToValueAtTime(0.001, t + 0.32)
      osc.connect(amp)
      osc.start(t)
      osc.stop(t + 0.35)
      return
    }
    const snare = kind === 'snare'
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const length = snare ? 0.16 : 0.045
    source.buffer = this.noise
    filter.type = snare ? 'bandpass' : 'highpass'
    filter.frequency.value = snare ? 1900 : 7500
    amp.gain.setValueAtTime((snare ? 0.42 : 0.16) * level, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + length)
    source.connect(filter)
    filter.connect(amp)
    source.start(t, Math.random() * 0.5)
    source.stop(t + length + 0.02)
  }

  countIn(t0, bpm) {
    const bar = barDuration(bpm)
    for (let k = 0; k < 4; k++) this.drum(t0 - bar + (k * bar) / 4, 'hat', 2.2)
  }

  click(t0, bpm) {
    const beat = barDuration(bpm) / 4
    for (let k = 0; k < BARS * 4; k++) this.drum(t0 + k * beat, 'hat', k % 4 ? 0.8 : 1.8)
  }

  band(t0, key, bpm) {
    const beat = 60 / bpm
    const root = bassRoot(key)
    for (let b = 0; b < BARS; b++) {
      const chord = root + BLUES_FORM[b % 12]
      const next = root + BLUES_FORM[(b + 1) % 12]
      for (let k = 0; k < 4; k++) {
        const t = t0 + (b * 4 + k) * beat
        this.drum(t, k % 2 ? 'snare' : 'kick')
        this.drum(t, 'hat')
        this.drum(t + (beat * 2) / 3, 'hat', 0.6)
        const bass = k === 3 && next !== chord ? next - 1 : chord + WALK[k]
        this.tone(t, beat * 0.95, hz(bass), 'triangle', 0.55, 900)
        if (k % 2) VOICING.forEach((step) => this.tone(t, beat * 0.45, hz(chord + step), 'sawtooth', 0.045, 1700))
      }
    }
  }

  lead(event, t0) {
    const t = t0 + event.t
    const freq = hz(event.midi)
    if (event.who === TEACHER) {
      this.tone(t, event.dur + 0.18, freq, 'sawtooth', 0.16, 2600)
      this.tone(t, event.dur + 0.18, freq * 1.004, 'square', 0.05, 2000)
    } else {
      this.tone(t, event.dur + 0.12, freq, 'triangle', 0.3, 3200)
    }
  }

  play(buffer, t0, offset = 0) {
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.connect(this.out)
    source.start(t0, offset)
    this.sources.push(source)
  }
}

export const engine = new Engine()

export async function openMicrophone() {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  })
}

export function createListener(stream) {
  const ctx = engine.ctx
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 2048
  ctx.createMediaStreamSource(stream).connect(analyser)
  const samples = new Float32Array(analyser.fftSize)
  return {
    sampleRate: ctx.sampleRate,
    read() {
      analyser.getFloatTimeDomainData(samples)
      return samples
    },
  }
}
