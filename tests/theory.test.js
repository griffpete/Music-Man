import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BARS, chordName, inKey, leadNotes, makeTurns, scoreSession, turnRanges, writeLines } from '../src/music/theory.js'
import { midiFromSamples } from '../src/audio/pitch.js'

const lesson = { key: 'A', bpm: 96, seed: 7, turns: makeTurns(4) }

test('trading fours alternates every four bars', () => {
  assert.equal(lesson.turns.length, BARS)
  assert.deepEqual(lesson.turns.slice(0, 8).join(''), 'TTTTYYYY')
  assert.equal(turnRanges(lesson.turns, 'Y').length, 3)
})

test('chords follow a twelve bar blues', () => {
  assert.equal(chordName('A', 0), 'A7')
  assert.equal(chordName('A', 4), 'D7')
  assert.equal(chordName('A', 8), 'E7')
  assert.equal(chordName('Bb', 8), 'F7')
})

test('teacher lines stay in the blues scale and only in teacher bars', () => {
  const events = writeLines(lesson, 'T', lesson.seed)
  const bar = 240 / lesson.bpm
  assert.ok(events.length > 20)
  events.forEach((e) => {
    assert.ok(leadNotes('A').includes(e.midi))
    assert.equal(lesson.turns[Math.floor(e.t / bar)], 'T')
  })
  assert.deepEqual(writeLines(lesson, 'T', lesson.seed), events)
})

test('scoring counts notes in key per turn', () => {
  const bar = 240 / lesson.bpm
  const events = [
    { t: 4 * bar, dur: 0.2, midi: 69, who: 'Y' },
    { t: 4 * bar + 0.5, dur: 0.2, midi: 72, who: 'Y' },
    { t: 4 * bar + 1, dur: 0.2, midi: 70, who: 'Y' },
    { t: 12 * bar, dur: 0.2, midi: 76, who: 'Y' },
  ]
  const result = scoreSession(lesson, events)
  assert.equal(result.total, 4)
  assert.equal(result.good, 3)
  assert.equal(result.best, 2)
  assert.equal(result.percent, 75)
  assert.equal(result.turns[0].percent, 67)
  assert.equal(result.turns[1].percent, 100)
  assert.equal(result.turns[2].percent, null)
  assert.ok(inKey(69, 9) && !inKey(70, 9))
})

test('pitch detection finds guitar range notes', () => {
  const rate = 48000
  for (const midi of [45, 57, 64, 69, 76, 81]) {
    const freq = 440 * Math.pow(2, (midi - 69) / 12)
    const samples = new Float32Array(2048).map((_, i) => 0.4 * Math.sin((2 * Math.PI * freq * i) / rate) + 0.15 * Math.sin((4 * Math.PI * freq * i) / rate))
    assert.equal(midiFromSamples(samples, rate), midi)
  }
  assert.equal(midiFromSamples(new Float32Array(2048), rate), -1)
})
