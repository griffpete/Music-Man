import { TEACHER, barDuration, bassRoot, chordAt, hz } from '../music/theory.js'

const VOICINGS = {
  '7': [16, 22, 26, 33],
  m7: [15, 22, 26, 31],
  maj7: [16, 23, 26, 31],
}

const THIRD = { '7': 4, m7: 3, maj7: 4 }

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
    this.tap = ctx.createMediaStreamDestination()
    this.compressor.connect(this.tap)
    this.inputs = []
    this.leadBus = ctx.createGain()
    this.leadBus.connect(this.out)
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
    ;(this.inputs || []).forEach((input) => input.disconnect())
    if (this.out) {
      this.out.disconnect()
      this.compressor.disconnect()
    }
    this.inputs = []
    this.out = null
    this.sources = []
  }

  mix(micStream) {
    if (micStream) {
      const input = this.ctx.createMediaStreamSource(micStream)
      const gain = this.ctx.createGain()
      gain.gain.value = 1.4
      input.connect(gain)
      gain.connect(this.tap)
      this.inputs.push(input, gain)
    }
    return this.tap.stream
  }

  decode(arrayBuffer) {
    return this.ctx.decodeAudioData(arrayBuffer)
  }

  tone(t, dur, freq, type, gain, cutoff, bus = this.out) {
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
    amp.connect(bus)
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
    const shapes = {
      snare: { type: 'bandpass', freq: 1900, gain: 0.42, length: 0.16 },
      hat: { type: 'highpass', freq: 7500, gain: 0.16, length: 0.045 },
      ride: { type: 'highpass', freq: 5200, gain: 0.09, length: 0.32 },
    }
    const shape = shapes[kind]
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    source.buffer = this.noise
    filter.type = shape.type
    filter.frequency.value = shape.freq
    amp.gain.setValueAtTime(shape.gain * level, t)
    amp.gain.exponentialRampToValueAtTime(0.001, t + shape.length)
    source.connect(filter)
    filter.connect(amp)
    source.start(t, Math.random() * 0.5)
    source.stop(t + shape.length + 0.02)
  }

  countIn(t0, bpm) {
    const bar = barDuration(bpm)
    for (let k = 0; k < 4; k++) this.drum(t0 - bar + (k * bar) / 4, 'hat', 2.2)
  }

  click(t0, bpm, bars) {
    const beat = barDuration(bpm) / 4
    for (let k = 0; k < bars * 4; k++) this.drum(t0 + k * beat, 'hat', k % 4 ? 0.8 : 1.8)
  }

  bass(t, dur, midi, level = 0.55) {
    this.tone(t, dur, hz(midi), 'triangle', level, 900)
  }

  chord(t, dur, root, quality, level = 0.045, type = 'sawtooth', cutoff = 1700) {
    VOICINGS[quality].forEach((step) => this.tone(t, dur, hz(root + step), type, level, cutoff))
  }

  band(t0, lesson, key, bpm) {
    const beat = 60 / bpm
    const low = bassRoot(key)
    const bars = lesson.turns.length
    for (let b = 0; b < bars; b++) {
      const chord = chordAt(lesson, b, key)
      const next = chordAt(lesson, b + 1, key)
      const fold = (m) => (m > low + 9 ? m - 12 : m)
      const root = fold(low + chord.offset)
      const nextRoot = fold(low + next.offset)
      const tb = t0 + b * 4 * beat
      this[lesson.style](tb, beat, root, nextRoot, chord, b)
    }
  }

  shuffle(tb, beat, root, nextRoot, chord) {
    const walk = [0, THIRD[chord.quality], 7, 9]
    for (let k = 0; k < 4; k++) {
      const t = tb + k * beat
      this.drum(t, k % 2 ? 'snare' : 'kick')
      this.drum(t, 'hat')
      this.drum(t + (beat * 2) / 3, 'hat', 0.6)
      this.bass(t, beat * 0.95, k === 3 && nextRoot !== root ? nextRoot - 1 : root + walk[k])
      if (k % 2) this.chord(t, beat * 0.45, root, chord.quality)
    }
  }

  swing(tb, beat, root, nextRoot, chord, bar) {
    const swung = (beat * 2) / 3
    const third = THIRD[chord.quality]
    const line = [root, root + third, root + 7, nextRoot + (bar % 2 ? 1 : -1)]
    for (let k = 0; k < 4; k++) {
      const t = tb + k * beat
      this.drum(t, 'ride', k % 2 ? 1 : 1.2)
      if (k % 2) {
        this.drum(t + swung, 'ride', 0.7)
        this.drum(t, 'hat', 0.9)
      }
      this.drum(t, 'kick', 0.18)
      this.bass(t, beat * 0.9, line[k], 0.5)
    }
    const hits = bar % 2 ? [1 + 2 / 3, 3] : [0, 2 + 2 / 3]
    hits.forEach((h) => this.chord(tb + h * beat, beat * 0.35, root, chord.quality, 0.05, 'triangle', 2400))
  }

  funk(tb, beat, root, nextRoot, chord) {
    const sixteenth = beat / 4
    for (let k = 0; k < 16; k++) this.drum(tb + k * sixteenth, 'hat', k % 2 ? 0.5 : 1)
    ;[0, 3, 10].forEach((k) => this.drum(tb + k * sixteenth, 'kick'))
    ;[4, 12].forEach((k) => this.drum(tb + k * sixteenth, 'snare'))
    ;[7, 15].forEach((k) => this.drum(tb + k * sixteenth, 'snare', 0.25))
    ;[[0, 0], [3, 12], [6, 0], [10, 10], [11, 12], [14, 7]].forEach(([k, step]) => this.bass(tb + k * sixteenth, sixteenth * 1.6, root + step, 0.6))
    ;[2, 7, 10, 15].forEach((k) => this.chord(tb + k * sixteenth, sixteenth * 0.9, root, chord.quality, 0.05, 'square', 2600))
  }

  rock(tb, beat, root, nextRoot, chord) {
    for (let k = 0; k < 8; k++) {
      const t = tb + (k * beat) / 2
      this.drum(t, 'hat', k % 2 ? 0.6 : 1)
      this.bass(t, beat * 0.45, root, 0.6)
    }
    ;[0, 2, 2.5].forEach((k) => this.drum(tb + k * beat, 'kick'))
    ;[1, 3].forEach((k) => this.drum(tb + k * beat, 'snare'))
    ;[0, 2].forEach((k) => {
      this.tone(tb + k * beat, beat * 1.8, hz(root + 12), 'sawtooth', 0.06, 1400)
      this.tone(tb + k * beat, beat * 1.8, hz(root + 19), 'sawtooth', 0.05, 1400)
    })
  }

  lead(event, t0) {
    const t = t0 + event.t
    const freq = hz(event.midi)
    if (event.who === TEACHER) {
      this.tone(t, event.dur + 0.18, freq, 'sawtooth', 0.16, 2600, this.leadBus)
      this.tone(t, event.dur + 0.18, freq * 1.004, 'square', 0.05, 2000, this.leadBus)
    } else {
      this.tone(t, event.dur + 0.12, freq, 'triangle', 0.3, 3200)
    }
  }

  play(buffer, t0, offset = 0, bus = this.out) {
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.connect(bus)
    source.start(t0, offset)
    this.sources.push(source)
  }

  setTeacherVolume(level) {
    if (this.leadBus) this.leadBus.gain.setTargetAtTime(level, this.ctx.currentTime, 0.02)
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
