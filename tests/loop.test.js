import { test } from 'node:test'
import assert from 'node:assert/strict'
import { encodeWav, findDownbeat, fitLoop } from '../src/audio/loop.js'

const rate = 8000
const take = (hitAt) => {
  const data = new Float32Array(rate * 3)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 0.002
  const start = Math.round(hitAt * rate)
  for (let i = 0; i < 800; i++) data[start + i] = Math.sin(i * 0.3) * Math.exp(-i / 300) * 0.8
  return data
}

test('finds the first hit near the expected downbeat', () => {
  const found = findDownbeat(take(1.08), rate, 1)
  assert.ok(Math.abs(found / rate - 1.08) < 0.006, `found ${found / rate}`)
  const early = findDownbeat(take(0.9), rate, 1)
  assert.ok(Math.abs(early / rate - 0.9) < 0.006, `found ${early / rate}`)
})

test('falls back to the expected time when nothing is played', () => {
  assert.equal(findDownbeat(new Float32Array(rate * 2), rate, 1), rate)
})

test('fits a take to exactly one loop and wraps the ring out', () => {
  const data = take(1)
  data[Math.round(2 * rate) + 50] = 0.5
  const loop = fitLoop(data, rate, rate, 1)
  assert.equal(loop.length, rate)
  assert.ok(loop[50] - data[rate + 50] > 0.4)
  assert.equal(Math.abs(loop[0]), 0)
})

test('writes a valid wav header', () => {
  const wav = new DataView(encodeWav(new Float32Array(100), rate))
  assert.equal(wav.byteLength, 244)
  assert.equal(wav.getUint32(24, true), rate)
})
