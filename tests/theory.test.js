import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  FORMS, chordAt, echoLines, gradeFor, isGoodNote, leadNotes, makeTurns, normalizeLesson, practiceStats, scoreSession, totalBars,
  tabLine, tabPosition, turnRanges, writeLines,
} from '../src/music/theory.js'
import { seedLessons } from '../src/music/seedLessons.js'
import { midiFromSamples } from '../src/audio/pitch.js'

const lesson = normalizeLesson({ id: 'x', key: 'A', bpm: 96, seed: 7, style: 'shuffle', form: 'blues12', scale: 'minorBlues', trade: 4, choruses: 2 })
const bar = 240 / lesson.bpm

test('legacy lessons are upgraded', () => {
  const old = normalizeLesson({ id: 'o', key: 'A', bpm: 90, style: 'Jazz', turns: makeTurns(4, 24) })
  assert.equal(old.style, 'swing')
  assert.equal(old.form, 'blues12')
  assert.equal(old.turns.length, 24)
  assert.equal(old.mode, 'trade')
})

test('every seed lesson is valid', () => {
  seedLessons().forEach((l) => {
    assert.equal(l.turns.length, totalBars(l))
    assert.ok(FORMS[l.form])
  })
})

test('trading fours alternates every four bars', () => {
  assert.equal(lesson.turns.slice(0, 8).join(''), 'TTTTYYYY')
  assert.equal(turnRanges(lesson.turns, 'Y').length, 3)
})

test('chords follow each form', () => {
  assert.equal(chordAt(lesson, 4).name, 'D7')
  assert.equal(chordAt(lesson, 8).name, 'E7')
  const iiVI = normalizeLesson({ ...lesson, key: 'Bb', form: 'iiVI', choruses: 3 })
  assert.deepEqual([0, 1, 2].map((b) => chordAt(iiVI, b).name), ['Cm7', 'F7', 'Bbmaj7'])
  assert.equal(chordAt(normalizeLesson({ ...lesson, form: 'minorBlues' }), 0).name, 'Am7')
})

test('generated lines stay in the scale and in their own bars', () => {
  const events = writeLines(lesson, 'T', lesson.seed)
  assert.ok(events.length > 20)
  events.forEach((e) => {
    assert.ok(leadNotes('A', 'minorBlues').includes(e.midi))
    assert.equal(lesson.turns[Math.floor(e.t / bar)], 'T')
  })
  assert.deepEqual(writeLines(lesson, 'T', lesson.seed), events)
  const every = writeLines(lesson, 'T', 3, { everyBar: true })
  assert.ok(every.some((e) => lesson.turns[Math.floor(e.t / bar)] === 'Y'))
})

test('transposed lines follow the new key', () => {
  const events = writeLines(lesson, 'T', 5, { key: 'C', bpm: 80 })
  events.forEach((e) => assert.ok(leadNotes('C', 'minorBlues').includes(e.midi)))
})

test('a clean generated student scores well on every dimension', () => {
  const teacher = writeLines(lesson, 'T', 1)
  const student = writeLines(lesson, 'Y', 2)
  const result = scoreSession(lesson, [...teacher, ...student])
  assert.equal(result.dims.notes, 100)
  assert.equal(result.dims.timing, 100)
  assert.ok(result.dims.chordTones >= 80)
  assert.ok(result.overall >= 80)
  assert.ok(['S', 'A', 'B'].includes(result.grade))
  assert.ok(result.tips.length >= 1)
})

test('wrong notes lower note choice and produce a tip', () => {
  const student = [0, 1, 2, 3].map((k) => ({ t: 4 * bar + k * (bar / 4), dur: 0.2, midi: 70, who: 'Y' }))
  const result = scoreSession(lesson, student)
  assert.equal(result.dims.notes, 0)
  assert.ok(result.tips.some((t) => t.includes('Bb')))
  assert.ok(!isGoodNote(70, lesson, 4))
})

test('echo mode rewards playing the line back', () => {
  const echo = normalizeLesson({ ...lesson, mode: 'echo', trade: 2, turns: makeTurns(2, 24) })
  const teacher = writeLines(echo, 'T', 9)
  const perfect = scoreSession(echo, [...teacher, ...echoLines(echo, teacher, 1, { accuracy: 1 })])
  const sloppy = scoreSession(echo, [...teacher, ...echoLines(echo, teacher, 1, { accuracy: 0.3 })])
  assert.equal(perfect.dims.echo, 100)
  assert.ok(sloppy.dims.echo < perfect.dims.echo)
})

test('no notes means no grade', () => {
  const result = scoreSession(lesson, [])
  assert.equal(result.overall, 0)
  assert.equal(result.grade, '–')
})

test('grades and practice stats', () => {
  assert.equal(gradeFor(96), 'S')
  assert.equal(gradeFor(70), 'C')
  const today = new Date('2026-12-15T12:00:00')
  const day = (d) => new Date(`2026-12-${d}T10:00:00`).toISOString()
  const stats = practiceStats([
    { createdAt: day(15), seconds: 120, overall: 80, xp: 10, breakdown: { notes: 90 } },
    { createdAt: day(14), seconds: 60, overall: 60, xp: 5, breakdown: { notes: 70 } },
    { createdAt: day(12), seconds: 60, overall: 70, xp: 5, breakdown: { notes: 50 } },
  ], today)
  assert.equal(stats.streak, 2)
  assert.equal(stats.minutes, 4)
  assert.equal(stats.xp, 20)
  assert.equal(stats.skills.find((s) => s.id === 'notes').value, 70)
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

test('each seeded unit stays in one key', async () => {
  const { seedLessons } = await import('../src/music/seedLessons.js')
  const units = {}
  for (const l of seedLessons()) (units[`${l.path}-${l.level}`] ||= new Set()).add(l.key)
  for (const keys of Object.values(units)) assert.equal(keys.size, 1)
})

test('moving a lesson reorders and renumbers units', async () => {
  const { moveLesson, tidy, swapUnits } = await import('../src/music/pathEdit.js')
  const make = (id, level, position) => ({ id, level, position, createdAt: id })
  const lessons = [make('a', 1, 0), make('b', 1, 1), make('c', 1, 2), make('d', 3, 0)]
  const inUnit = (list, level) => list.filter((l) => l.level === level).sort((x, y) => x.position - y.position).map((l) => l.id)
  const moved = moveLesson(lessons, 'a', 1, 3)
  assert.deepEqual(inUnit(moved, 1), ['b', 'c', 'a'])
  const across = tidy(moveLesson(lessons, 'b', 3, 0), { 3: 'Late' })
  assert.deepEqual(inUnit(across.lessons, 1), ['a', 'c'])
  assert.deepEqual(inUnit(across.lessons, 2), ['b', 'd'])
  assert.deepEqual(across.units, { 2: 'Late' })
  const swapped = swapUnits(across.lessons, across.units, 1, 2)
  assert.deepEqual(inUnit(swapped.lessons, 1), ['b', 'd'])
  assert.deepEqual(swapped.units, { 1: 'Late' })
})

test('tab positions stay in the key box', () => {
  assert.deepEqual(tabPosition(45, 'A'), { string: 5, fret: 5 })
  assert.deepEqual(tabPosition(48, 'A'), { string: 5, fret: 8 })
  assert.deepEqual(tabPosition(60, 'A'), { string: 2, fret: 5 })
  assert.deepEqual(tabPosition(64, 'A'), { string: 1, fret: 5 })
  assert.deepEqual(tabPosition(69, 'A'), { string: 0, fret: 5 })
  assert.equal(tabPosition(30, 'A'), null)
})

test('tab lines move up the neck smoothly', () => {
  const line = tabLine([{ midi: 69 }, { midi: 72 }, { midi: 74 }, { midi: 76 }], 'A')
  assert.deepEqual(line.map((p) => p.fret), [5, 8, 10, 12])
})

test('pitch detection does not jump an octave on bright low notes', () => {
  const rate = 48000
  for (const midi of [40, 43, 45, 47, 50, 52, 55, 57, 59, 60, 62, 64]) {
    const freq = 440 * Math.pow(2, (midi - 69) / 12)
    const samples = new Float32Array(2048).map((_, i) => {
      let v = 0
      for (let h = 1; h <= 6; h++) v += ([0.5, 0.9, 0.6, 0.4, 0.3, 0.2][h - 1] * Math.sin((2 * Math.PI * freq * h * i) / rate + h)) / 2
      return v * 0.4
    })
    assert.equal(midiFromSamples(samples, rate), midi, `midi ${midi}`)
  }
})

test('your own notes land around the 5th to 7th frets and follow you', () => {
  const mine = tabLine([{ midi: 45 }, { midi: 47 }, { midi: 50 }, { midi: 52 }, { midi: 55 }], 'E', true)
  assert.deepEqual(mine.map((p) => [p.string, p.fret]), [[5, 5], [5, 7], [4, 5], [4, 7], [3, 5]])
})
