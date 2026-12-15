const FRAME = 0.005

export function findDownbeat(data, rate, expected, reach = 0.2) {
  const frame = Math.max(1, Math.round(rate * FRAME))
  const energy = (i) => {
    let sum = 0
    for (let k = i; k < Math.min(data.length, i + frame); k++) sum += data[k] * data[k]
    return sum / frame
  }
  let peak = 0
  for (let i = 0; i < data.length; i += frame) peak = Math.max(peak, energy(i))
  if (!peak) return Math.round(expected * rate)
  const from = Math.max(0, Math.round((expected - reach) * rate))
  const to = Math.min(data.length - frame, Math.round((expected + reach) * rate))
  let quiet = energy(from)
  for (let i = from; i <= to; i += frame) {
    const e = energy(i)
    if (e > peak * 0.2 && e > quiet * 6) {
      let k = i
      while (k > from && Math.abs(data[k - 1]) > Math.sqrt(peak) * 0.05) k--
      return k
    }
    quiet = Math.max(1e-9, Math.min(quiet, e) * 0.5 + e * 0.5)
  }
  return Math.round(expected * rate)
}

export function fitLoop(data, rate, start, seconds) {
  const length = Math.round(seconds * rate)
  const out = new Float32Array(length)
  for (let i = 0; i < length; i++) out[i] = data[start + i] || 0
  const tail = Math.round(rate * 0.25)
  for (let i = 0; i < tail; i++) {
    const spill = data[start + length + i] || 0
    out[i] += spill * (1 - i / tail)
  }
  const fadeIn = Math.round(rate * 0.003)
  const fadeOut = Math.round(rate * 0.012)
  for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn
  for (let i = 0; i < fadeOut; i++) out[length - 1 - i] *= i / fadeOut
  return out
}

export function encodeWav(samples, rate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const text = (offset, value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true))
  return buffer
}

export function mono(audioBuffer) {
  const out = new Float32Array(audioBuffer.length)
  for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
    const data = audioBuffer.getChannelData(c)
    for (let i = 0; i < out.length; i++) out[i] += data[i] / audioBuffer.numberOfChannels
  }
  return out
}
