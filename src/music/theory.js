export const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
export const KEYS = NOTE_NAMES
export const KEY_PC = Object.fromEntries(NOTE_NAMES.map((name, pc) => [name, pc]))
export const TEACHER = 'T'
export const STUDENT = 'Y'
export const STRINGS = [64, 59, 55, 50, 45, 40]

export const CHORD_TONES = {
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
}

export const FORMS = {
  blues12: {
    name: '12-bar blues',
    bars: [[0, '7'], [0, '7'], [0, '7'], [0, '7'], [5, '7'], [5, '7'], [0, '7'], [0, '7'], [7, '7'], [5, '7'], [0, '7'], [7, '7']],
  },
  jazzBlues: {
    name: 'Jazz blues',
    bars: [[0, '7'], [5, '7'], [0, '7'], [0, '7'], [5, '7'], [5, '7'], [0, '7'], [9, '7'], [2, 'm7'], [7, '7'], [0, '7'], [7, '7']],
  },
  minorBlues: {
    name: 'Minor blues',
    bars: [[0, 'm7'], [0, 'm7'], [0, 'm7'], [0, 'm7'], [5, 'm7'], [5, 'm7'], [0, 'm7'], [0, 'm7'], [8, '7'], [7, '7'], [0, 'm7'], [7, '7']],
  },
  iiVI: {
    name: 'ii–V–I',
    bars: [[2, 'm7'], [7, '7'], [0, 'maj7'], [0, 'maj7'], [2, 'm7'], [7, '7'], [0, 'maj7'], [7, '7']],
  },
  vamp: {
    name: 'Minor vamp',
    bars: [[0, 'm7'], [0, 'm7'], [5, '7'], [5, '7']],
  },
}

export const SCALES = {
  minorBlues: { name: 'Minor blues', steps: [0, 3, 5, 6, 7, 10] },
  minorPent: { name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10] },
  majorPent: { name: 'Major pentatonic', steps: [0, 2, 4, 7, 9] },
  majorBlues: { name: 'Major blues', steps: [0, 2, 3, 4, 7, 9] },
  mixolydian: { name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10] },
  dorian: { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
  major: { name: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] },
}

export const FEELS = {
  shuffle: { name: 'Shuffle', swing: true },
  swing: { name: 'Swing', swing: true },
  funk: { name: 'Funk', swing: false },
  rock: { name: 'Rock', swing: false },
}

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=480&h=480&q=70`

export const GENRES = [
  {
    id: 'blues', name: 'Blues', tagline: 'Where every guitarist starts', color: '#2f6fed', shade: '#1f53c0', soft: '#e8f0ff',
    image: photo('1499314722718-0827eb4deb71'), credit: 'César Guadarrama Cantú', creditUrl: 'https://unsplash.com/photos/man-playing-saxophone-1FlHdAg6Mzs',
  },
  {
    id: 'rock', name: 'Rock', tagline: 'Big riffs, bigger bends', color: '#e5484d', shade: '#b8363a', soft: '#ffeceb',
    image: photo('1500223549-887be537a3a2'), credit: 'Harry Knight', creditUrl: 'https://unsplash.com/photos/OYjRGPStC5w',
  },
  {
    id: 'jazz', name: 'Jazz', tagline: 'Speak the language of the changes', color: '#7c4dcc', shade: '#5f37a6', soft: '#f1eaff',
    image: photo('1490915829216-3f2347b1e830'), credit: 'AJ Garcia', creditUrl: 'https://unsplash.com/photos/greyscale-photo-of-man-playing-electric-guitar-on-stage-Io89_xzWFp0',
  },
  {
    id: 'funk', name: 'Funk', tagline: 'Rhythm first, always', color: '#e08a00', shade: '#b56f00', soft: '#fff3dc',
    image: photo('1512404871764-1cf03a297841'), credit: 'Andy Lee', creditUrl: 'https://unsplash.com/photos/man-playing-as-electric-bass-guitar-FuDKEwFLsQU',
  },
]

export const PATHS = GENRES
export const genreOf = (id) => GENRES.find((g) => g.id === id) || GENRES[0]

export const MODES = {
  trade: { name: 'Trade' },
  echo: { name: 'Echo' },
}

const LEGACY_FEELS = { Blues: 'shuffle', Jazz: 'swing', Gospel: 'shuffle', Funk: 'funk' }

export const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12)
export const toMidi = (freq) => Math.round(69 + 12 * Math.log2(freq / 440))
export const relative = (midi, pc) => (((midi - pc) % 12) + 12) % 12
export const noteName = (midi) => NOTE_NAMES[((midi % 12) + 12) % 12]
export const barDuration = (bpm) => 240 / bpm
export const bassRoot = (key) => 40 + ((KEY_PC[key] - 4 + 12) % 12)
export const transpose = (key, steps) => NOTE_NAMES[(((KEY_PC[key] + steps) % 12) + 12) % 12]

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const formLength = (lesson) => FORMS[lesson.form].bars.length
export const totalBars = (lesson) => formLength(lesson) * lesson.choruses

export function makeTurns(size, total) {
  return Array.from({ length: total }, (_, i) => (Math.floor(i / size) % 2 ? STUDENT : TEACHER))
}

export function normalizeLesson(lesson) {
  const form = FORMS[lesson.form] ? lesson.form : 'blues12'
  const choruses = Math.max(1, Math.min(6, Number(lesson.choruses) || (form === 'blues12' ? 2 : 3)))
  const total = FORMS[form].bars.length * choruses
  const trade = lesson.trade || 4
  const turns = Array.isArray(lesson.turns) && lesson.turns.length === total ? lesson.turns : makeTurns(trade, total)
  return {
    ...lesson,
    key: KEY_PC[lesson.key] === undefined ? 'A' : lesson.key,
    style: FEELS[lesson.style] ? lesson.style : LEGACY_FEELS[lesson.style] || 'shuffle',
    form,
    scale: SCALES[lesson.scale] ? lesson.scale : 'minorBlues',
    choruses,
    trade,
    turns,
    level: lesson.level || 1,
    path: GENRES.some((g) => g.id === lesson.path) ? lesson.path : lesson.path === 'groove' ? (lesson.style === 'rock' ? 'rock' : 'funk') : 'blues',
    mode: MODES[lesson.mode] ? lesson.mode : 'trade',
    notes: lesson.notes || '',
    published: lesson.published ?? true,
    backing: lesson.backing || { kind: 'gen' },
    teacher: lesson.teacher || { kind: 'gen' },
  }
}

export function chordAt(lesson, bar, key = lesson.key) {
  const bars = FORMS[lesson.form].bars
  const [offset, quality] = bars[bar % bars.length]
  const rootPc = (KEY_PC[key] + offset) % 12
  return { offset, quality, rootPc, name: NOTE_NAMES[rootPc] + quality, tones: CHORD_TONES[quality].map((s) => (rootPc + s) % 12) }
}

export const isChordTone = (midi, chord) => chord.tones.includes(((midi % 12) + 12) % 12)

export function isGoodNote(midi, lesson, bar, key = lesson.key) {
  return SCALES[lesson.scale].steps.includes(relative(midi, KEY_PC[key])) || isChordTone(midi, chordAt(lesson, bar, key))
}

export function scaleNoteNames(lesson, key = lesson.key) {
  return SCALES[lesson.scale].steps.map((s) => NOTE_NAMES[(KEY_PC[key] + s) % 12])
}

export function leadNotes(key, scale) {
  const pc = KEY_PC[key]
  const low = bassRoot(key) + 15
  const notes = []
  for (let m = low; m <= low + 24; m++) if (SCALES[scale].steps.includes(relative(m, pc))) notes.push(m)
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

export function slotsFor(style, beat) {
  const offbeat = FEELS[style].swing ? (beat * 2) / 3 : beat / 2
  const slots = []
  for (let b = 0; b < 4; b++) slots.push(b * beat, b * beat + offbeat)
  return slots
}

function phraseBar(rand, notes, state, lesson, bar, barDur, key, who, outsideChance) {
  const beat = barDur / 4
  const slots = slotsFor(lesson.style, beat)
  const density = lesson.style === 'funk' ? 0.45 : 0.55
  const hits = slots.map((_, i) => i === 0 || rand() < density)
  if (lesson.turns[bar + 1] !== who) hits[6] = hits[7] = false
  const chord = chordAt(lesson, bar, key)
  const events = []
  for (let i = 0; i < 8; i++) {
    if (!hits[i]) continue
    let next = i + 1
    while (next < 8 && !hits[next]) next++
    const end = next < 8 ? slots[next] : barDur
    if (i === 0 || i === 4) {
      const targets = notes.map((m, index) => ({ m, index })).filter(({ m }) => isChordTone(m, chord))
      if (targets.length) {
        targets.sort((a, b) => Math.abs(a.index - state.index) - Math.abs(b.index - state.index))
        state.index = targets[0].index
      }
    } else {
      state.index = Math.max(0, Math.min(notes.length - 1, state.index + Math.round((rand() - 0.5) * 4)))
    }
    const outside = outsideChance && rand() < outsideChance ? 1 : 0
    const length = lesson.style === 'funk' ? Math.min(end - slots[i], beat * 0.5) : Math.min(end - slots[i], beat * 1.5)
    events.push({ t: bar * barDur + slots[i], dur: length * 0.92, midi: notes[state.index] + outside, who })
  }
  return events
}

export function writeLines(lesson, who, seed, { key = lesson.key, bpm = lesson.bpm, outsideChance = 0, everyBar = false } = {}) {
  const rand = rng(seed)
  const notes = leadNotes(key, lesson.scale)
  const barDur = barDuration(bpm)
  const state = { index: Math.floor(notes.length / 2) }
  const owners = everyBar ? lesson.turns.map(() => who) : lesson.turns
  const shaped = { ...lesson, turns: owners }
  const events = []
  for (let bar = 0; bar < owners.length; bar++) {
    if (owners[bar] !== who) continue
    events.push(...phraseBar(rand, notes, state, shaped, bar, barDur, key, who, outsideChance))
  }
  return events
}

export function echoLines(lesson, teacherEvents, seed, { bpm = lesson.bpm, accuracy = 0.85 } = {}) {
  const rand = rng(seed)
  const barDur = barDuration(bpm)
  const teacherTurns = turnRanges(lesson.turns, TEACHER)
  const events = []
  turnRanges(lesson.turns, STUDENT).forEach((turn) => {
    const call = [...teacherTurns].reverse().find((t) => t.to < turn.from)
    if (!call) return
    const shift = (turn.from - call.from) * barDur
    const limit = (turn.to + 1) * barDur
    teacherEvents
      .filter((e) => e.t >= call.from * barDur && e.t < (call.to + 1) * barDur)
      .forEach((e) => {
        const t = e.t + shift
        if (t >= limit) return
        const miss = rand() > accuracy
        events.push({ t, dur: e.dur, midi: e.midi + (miss ? (rand() < 0.5 ? -2 : 2) : 0), who: STUDENT })
      })
  })
  return events
}

function lcs(a, b) {
  const grid = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) grid[i][j] = a[i - 1] === b[j - 1] ? grid[i - 1][j - 1] + 1 : Math.max(grid[i - 1][j], grid[i][j - 1])
  return grid[a.length][b.length]
}

const average = (values) => {
  const list = values.filter((v) => v !== null && v !== undefined)
  return list.length ? Math.round(list.reduce((s, v) => s + v, 0) / list.length) : null
}

export function gradeFor(score) {
  if (score >= 95) return 'S'
  if (score >= 85) return 'A'
  if (score >= 72) return 'B'
  if (score >= 60) return 'C'
  return 'D'
}

export const DIMENSIONS = {
  notes: 'Note choice',
  chordTones: 'Chord tones',
  timing: 'Timing',
  space: 'Space',
  range: 'Range',
  echo: 'Echo',
}

const WEIGHTS = {
  trade: { notes: 0.35, chordTones: 0.2, timing: 0.2, space: 0.15, range: 0.1 },
  echo: { echo: 0.4, notes: 0.2, chordTones: 0.1, timing: 0.2, space: 0.1 },
}

export function scoreSession(lesson, events, { key = lesson.key, bpm = lesson.bpm } = {}) {
  const barDur = barDuration(bpm)
  const beat = barDur / 4
  const slots = slotsFor(lesson.style, beat).slice(0, 2).concat(beat)
  const mine = events.filter((e) => e.who === STUDENT).sort((a, b) => a.t - b.t)
  const teacher = events.filter((e) => e.who === TEACHER).sort((a, b) => a.t - b.t)
  const barOf = (e) => Math.min(lesson.turns.length - 1, Math.floor(e.t / barDur))
  const good = mine.filter((e) => isGoodNote(e.midi, lesson, barOf(e), key))

  let run = 0
  let best = 0
  mine.forEach((e) => {
    run = isGoodNote(e.midi, lesson, barOf(e), key) ? run + 1 : 0
    best = Math.max(best, run)
  })

  const strong = mine.filter((e) => {
    const position = (e.t % barDur) / beat
    return Math.min(Math.abs(position), Math.abs(position - 2), Math.abs(position - 4)) < 0.2
  })
  const landed = strong.filter((e) => isChordTone(e.midi, chordAt(lesson, barOf(e), key)))

  const onGrid = mine.filter((e) => {
    const inBeat = e.t % beat
    return Math.min(...slots.map((s) => Math.abs(inBeat - s))) < beat * 0.12
  })

  const studentTurns = turnRanges(lesson.turns, STUDENT)
  const teacherTurns = turnRanges(lesson.turns, TEACHER)

  const turns = studentTurns.map((range, i) => {
    const start = range.from * barDur
    const end = (range.to + 1) * barDur
    const notes = mine.filter((e) => e.t >= start && e.t < end)
    const hits = notes.filter((e) => isGoodNote(e.midi, lesson, barOf(e), key)).length
    const filled = notes.reduce((sum, e) => sum + Math.min(e.dur, end - e.t), 0) / (end - start)
    const space = !notes.length ? 0 : filled < 0.2 ? (filled / 0.2) * 100 : filled > 0.75 ? Math.max(0, 100 - (filled - 0.75) * 400) : 100
    let echo = null
    if (lesson.mode === 'echo') {
      const call = [...teacherTurns].reverse().find((t) => t.to < range.from)
      if (call) {
        const target = teacher.filter((e) => e.t >= call.from * barDur && e.t < (call.to + 1) * barDur).map((e) => e.midi % 12)
        const answer = notes.map((e) => e.midi % 12)
        echo = target.length ? Math.round((lcs(target, answer) / Math.max(target.length, answer.length)) * 100) : null
      }
    }
    return {
      label: `Turn ${i + 1}`,
      notes: notes.map((e) => ({ name: noteName(e.midi), ok: isGoodNote(e.midi, lesson, barOf(e), key), chordTone: isChordTone(e.midi, chordAt(lesson, barOf(e), key)) })),
      percent: notes.length ? Math.round((hits / notes.length) * 100) : null,
      filled,
      space,
      echo,
    }
  })

  const span = mine.length ? Math.max(...mine.map((e) => e.midi)) - Math.min(...mine.map((e) => e.midi)) : 0
  const dims = {
    notes: mine.length ? Math.round((good.length / mine.length) * 100) : 0,
    chordTones: strong.length ? Math.round((landed.length / strong.length) * 100) : null,
    timing: mine.length ? Math.round((onGrid.length / mine.length) * 100) : 0,
    space: average(turns.map((t) => t.space)) ?? 0,
    range: Math.min(100, Math.round((span / 12) * 100)),
  }
  if (lesson.mode === 'echo') dims.echo = average(turns.map((t) => t.echo)) ?? 0

  const weights = WEIGHTS[lesson.mode] || WEIGHTS.trade
  let weighted = 0
  let weightSum = 0
  Object.entries(weights).forEach(([dim, weight]) => {
    if (dims[dim] === null || dims[dim] === undefined) return
    weighted += dims[dim] * weight
    weightSum += weight
  })
  const overall = mine.length && weightSum ? Math.round(weighted / weightSum) : 0

  return {
    overall,
    grade: mine.length ? gradeFor(overall) : '–',
    xp: Math.round(overall * 0.5 + good.length * 2),
    dims,
    total: mine.length,
    good: good.length,
    best,
    percent: dims.notes,
    turns,
    tips: coachTips(lesson, dims, turns, mine, key, barOf),
  }
}

function coachTips(lesson, dims, turns, mine, key, barOf) {
  if (!mine.length) return ['Turn on "Use my guitar" and play during the blue bars.']
  const tips = []
  const ranked = Object.entries(dims)
    .filter(([, value]) => value !== null && value < 80)
    .sort((a, b) => a[1] - b[1])
  ranked.slice(0, 2).forEach(([dim]) => {
    if (dim === 'notes') {
      const outside = [...new Set(mine.filter((e) => !isGoodNote(e.midi, lesson, barOf(e), key)).map((e) => noteName(e.midi)))]
      tips.push(`Stay inside ${SCALES[lesson.scale].name.toLowerCase()}: ${scaleNoteNames(lesson, key).join(' ')}.${outside.length ? ` ${outside.slice(0, 3).join(', ')} slipped out.` : ''}`)
    }
    if (dim === 'chordTones') {
      const counts = {}
      mine.forEach((e) => {
        const name = chordAt(lesson, barOf(e), key).name
        counts[name] = (counts[name] || 0) + 1
      })
      const chordName = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
      const chord = chordAt(lesson, mine.map(barOf).find((b) => chordAt(lesson, b, key).name === chordName), key)
      tips.push(`Land on chord tones on beats 1 and 3. Over ${chord.name}, aim for ${NOTE_NAMES[chord.tones[1]]} or ${NOTE_NAMES[chord.tones[3]]}.`)
    }
    if (dim === 'timing') tips.push('Lock in with the hi-hat. Start your phrases right on the beat.')
    if (dim === 'space') {
      const busy = turns.filter((t) => t.filled > 0.75).length >= turns.filter((t) => t.filled < 0.2).length
      tips.push(busy ? 'Leave more space. Play a short phrase, then breathe.' : 'Say a little more. Try a run through the whole box.')
    }
    if (dim === 'range') tips.push('Use more of the neck. Reach for the same notes an octave up.')
    if (dim === 'echo') tips.push("Listen to Hunter's whole line first, then play it back note for note.")
  })
  if (!tips.length) tips.push('Strong session. Try it at full tempo, then move on to the next lesson.')
  return tips
}

export function practiceStats(scores, now = new Date()) {
  const days = new Set(scores.map((s) => new Date(s.createdAt).toDateString()))
  let streak = 0
  const cursor = new Date(now)
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
  while (days.has(cursor.toDateString())) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  const minutes = Math.round(scores.reduce((sum, s) => sum + (s.seconds || 0), 0) / 60)
  const recent = [...scores].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 10)
  const skills = Object.keys(DIMENSIONS)
    .filter((dim) => dim !== 'echo')
    .map((dim) => ({ id: dim, name: DIMENSIONS[dim], value: average(recent.map((s) => s.breakdown?.[dim])) ?? 0 }))
  return {
    streak,
    minutes,
    sessions: scores.length,
    average: average(scores.map((s) => s.overall ?? s.percent)) ?? 0,
    xp: scores.reduce((sum, s) => sum + (s.xp || 0), 0),
    skills,
  }
}
