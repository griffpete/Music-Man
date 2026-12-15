export const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
export const KEYS = ['A', 'Bb', 'C', 'D', 'E', 'G']
export const KEY_PC = { A: 9, Bb: 10, C: 0, D: 2, E: 4, G: 7 }
export const FEELS = ['Blues', 'Jazz', 'Funk', 'Gospel']
export const BLUES_FORM = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7]
export const BARS = 24
export const BLUE_SCALE = [0, 3, 5, 6, 7, 10]
export const IN_KEY = [0, 3, 4, 5, 6, 7, 10]
export const STRINGS = [64, 59, 55, 50, 45, 40]
export const TEACHER = 'T'
export const STUDENT = 'Y'

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12)
export const toMidi = (freq) => Math.round(69 + 12 * Math.log2(freq / 440))
export const relative = (midi, pc) => (((midi - pc) % 12) + 12) % 12
export const inKey = (midi, pc) => IN_KEY.includes(relative(midi, pc))
export const noteName = (midi) => NOTE_NAMES[((midi % 12) + 12) % 12]
export const barDuration = (bpm) => 240 / bpm
export const bassRoot = (key) => 40 + ((KEY_PC[key] - 4 + 12) % 12)
export const chordName = (key, bar) => NOTE_NAMES[(KEY_PC[key] + BLUES_FORM[bar % 12]) % 12] + '7'

export function makeTurns(size) {
  return Array.from({ length: BARS }, (_, i) => (Math.floor(i / size) % 2 ? STUDENT : TEACHER))
}

export function leadNotes(key) {
  const pc = KEY_PC[key]
  const low = bassRoot(key) + 15
  const notes = []
  for (let m = low; m <= low + 24; m++) if (BLUE_SCALE.includes(relative(m, pc))) notes.push(m)
  return notes
}

export function boxStartFret(key) {
  const start = (KEY_PC[key] - 4 + 12) % 12
  return start < 2 ? start + 12 : start
}

export function turnRanges(turns, who) {
  const ranges = []
  turns.forEach((w, bar) => {
    if (w !== who) return
    if (bar === 0 || turns[bar - 1] !== who) ranges.push({ from: bar, to: bar })
    else ranges[ranges.length - 1].to = bar
  })
  return ranges
}

export function writeLines(lesson, who, seed, outsideChance = 0) {
  const rand = rng(seed)
  const notes = leadNotes(lesson.key)
  const bar = barDuration(lesson.bpm)
  const beat = bar / 4
  const slots = []
  for (let b = 0; b < 4; b++) slots.push(b * beat, b * beat + (beat * 2) / 3)
  const events = []
  let index = Math.floor(notes.length / 2)
  for (let b = 0; b < BARS; b++) {
    if (lesson.turns[b] !== who) continue
    const hits = slots.map((_, i) => i === 0 || rand() < 0.55)
    if (lesson.turns[b + 1] !== who) hits[6] = hits[7] = false
    for (let i = 0; i < 8; i++) {
      if (!hits[i]) continue
      let next = i + 1
      while (next < 8 && !hits[next]) next++
      const end = next < 8 ? slots[next] : bar
      index = Math.max(0, Math.min(notes.length - 1, index + Math.round((rand() - 0.5) * 4)))
      const midi = notes[index] + (outsideChance && rand() < outsideChance ? 1 : 0)
      events.push({ t: b * bar + slots[i], dur: Math.min(end - slots[i], beat * 1.5) * 0.92, midi, who })
    }
  }
  return events
}

export function scoreSession(lesson, events) {
  const pc = KEY_PC[lesson.key]
  const bar = barDuration(lesson.bpm)
  const mine = events.filter((e) => e.who === STUDENT).sort((a, b) => a.t - b.t)
  let run = 0
  let best = 0
  mine.forEach((e) => {
    run = inKey(e.midi, pc) ? run + 1 : 0
    best = Math.max(best, run)
  })
  const good = mine.filter((e) => inKey(e.midi, pc)).length
  const turns = turnRanges(lesson.turns, STUDENT).map((range, i) => {
    const notes = mine.filter((e) => e.t >= range.from * bar && e.t < (range.to + 1) * bar)
    const hits = notes.filter((e) => inKey(e.midi, pc)).length
    return {
      label: `Turn ${i + 1}`,
      notes: notes.map((e) => ({ name: noteName(e.midi), ok: inKey(e.midi, pc) })),
      percent: notes.length ? Math.round((hits / notes.length) * 100) : null,
    }
  })
  return {
    total: mine.length,
    good,
    best,
    percent: mine.length ? Math.round((good / mine.length) * 100) : 0,
    turns,
  }
}
