import { TEACHER, barDuration, toMidi } from '../music/theory.js'

export function decimate(buffer) {
  const out = new Float32Array(buffer.length >> 1)
  for (let i = 0; i < out.length; i++) out[i] = (buffer[2 * i] + buffer[2 * i + 1]) * 0.5
  return out
}

export function detectPitch(buffer, sampleRate) {
  const n = buffer.length
  let rms = 0
  for (let i = 0; i < n; i++) rms += buffer[i] * buffer[i]
  if (Math.sqrt(rms / n) < 0.012) return 0
  const minLag = Math.floor(sampleRate / 1100)
  const maxLag = Math.min(Math.floor(sampleRate / 70), (n >> 1) - 2)
  const corr = new Float32Array(maxLag + 2)
  for (let lag = 0; lag <= maxLag + 1; lag++) {
    let sum = 0
    for (let i = 0; i < n - lag; i++) sum += buffer[i] * buffer[i + lag]
    corr[lag] = sum
  }
  let dip = minLag
  while (dip < maxLag && corr[dip] > corr[dip + 1]) dip++
  let best = dip
  for (let i = dip; i <= maxLag; i++) if (corr[i] > corr[best]) best = i
  if (best <= minLag || corr[best] < corr[0] * 0.35) return 0
  const a = corr[best - 1]
  const b = corr[best]
  const c = corr[best + 1]
  const denominator = a - 2 * b + c
  const shift = denominator ? (a - c) / (2 * denominator) : 0
  return sampleRate / (best + shift)
}

export function midiFromSamples(samples, sampleRate) {
  const freq = detectPitch(decimate(samples), sampleRate / 2)
  return freq ? toMidi(freq) : -1
}

export function createSegmenter(stableFrames) {
  let last = -1
  let candidate = -1
  let count = 0
  return (midi) => {
    if (midi === candidate) count++
    else {
      candidate = midi
      count = 1
    }
    const onset = count === stableFrames && midi !== -1 && midi !== last
    if (count >= stableFrames) last = midi
    return onset
  }
}

export function peaksOf(audioBuffer, count = 80) {
  const data = audioBuffer.getChannelData(0)
  const size = Math.max(1, Math.floor(data.length / count))
  const peaks = []
  for (let i = 0; i < count; i++) {
    let max = 0
    for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j += 16) max = Math.max(max, Math.abs(data[j]))
    peaks.push(max)
  }
  const top = Math.max(0.0001, ...peaks)
  return peaks.map((p) => Math.max(4, Math.round((p / top) * 100)))
}

export function transcribeTeacher(audioBuffer, offset, lesson) {
  const data = audioBuffer.getChannelData(0)
  const rate = audioBuffer.sampleRate
  const hop = 2048
  const bar = barDuration(lesson.bpm)
  const isOnset = createSegmenter(2)
  const events = []
  for (let w = 0; w + hop <= data.length; w += hop) {
    const midi = midiFromSamples(data.subarray(w, w + hop), rate)
    if (!isOnset(midi)) continue
    const t = (w - hop) / rate - offset
    const b = Math.floor(t / bar)
    if (t >= 0 && b < lesson.turns.length && lesson.turns[b] === TEACHER) events.push({ t, dur: 0.3, midi, who: TEACHER })
  }
  for (let i = 0; i < events.length - 1; i++) events[i].dur = Math.min(events[i + 1].t - events[i].t, 0.6)
  return events
}
