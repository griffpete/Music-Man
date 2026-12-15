import { makeTurns, normalizeLesson, FORMS } from './theory.js'

const L = (id, title, key, bpm, style, form, scale, trade, choruses, level, path, mode, notes) => ({ id, title, key, bpm, style, form, scale, trade, choruses, level, path, mode, notes })

const seeds = [
  L('shuffle-in-a', 'Shuffle in A', 'A', 96, 'shuffle', 'blues12', 'minorBlues', 4, 2, 1, 'blues', 'trade', 'Five notes, one box. Answer me with short phrases and land on A when your turn ends.'),
  L('echo-the-master', 'Echo the master', 'A', 84, 'shuffle', 'blues12', 'minorPent', 2, 2, 1, 'blues', 'echo', 'I play two bars, you play them back. Ears first, fingers second.'),
  L('texas-strut', 'Texas strut', 'E', 116, 'shuffle', 'blues12', 'minorBlues', 2, 2, 2, 'blues', 'trade', 'Quick trades. Grab one idea from my two bars and bend it your way.'),
  L('sweet-side', 'Sweet side', 'G', 84, 'shuffle', 'blues12', 'majorBlues', 4, 2, 2, 'blues', 'trade', 'Major blues. Lean on the 6th and slide into the 3rd for that sweet sound.'),
  L('slow-burn', 'Slow burn', 'C', 66, 'shuffle', 'minorBlues', 'minorBlues', 4, 2, 3, 'blues', 'trade', 'Minor blues, slow. Every note counts, so make them cry.'),
  L('highway', 'Highway', 'A', 128, 'rock', 'blues12', 'minorPent', 4, 2, 1, 'rock', 'trade', 'Big, simple, loud. Bend into the root and hold it.'),
  L('power-echo', 'Power echo', 'E', 120, 'rock', 'blues12', 'minorPent', 2, 2, 1, 'rock', 'echo', 'Copy my riff, then make it louder.'),
  L('arena', 'Arena', 'G', 136, 'rock', 'vamp', 'minorPent', 2, 4, 2, 'rock', 'trade', 'Two chords, a stadium of people. Short hooks they can sing back.'),
  L('night-drive', 'Night drive', 'D', 112, 'rock', 'blues12', 'minorBlues', 4, 2, 3, 'rock', 'trade', 'Add the blue note and let it scream.'),
  L('late-night', 'Late night', 'C', 120, 'swing', 'jazzBlues', 'mixolydian', 4, 2, 3, 'jazz', 'trade', 'Jazz blues. Hit the 3rd of every chord the moment it changes.'),
  L('bebop-echo', 'Bebop echo', 'F', 126, 'swing', 'jazzBlues', 'mixolydian', 2, 2, 3, 'jazz', 'echo', 'Bebop lines are a language. Repeat after me.'),
  L('minor-mood', 'Minor mood', 'D', 132, 'swing', 'minorBlues', 'dorian', 4, 2, 4, 'jazz', 'trade', 'Minor blues. The 6th of dorian is your secret color.'),
  L('two-five-one', 'Two five one', 'Bb', 140, 'swing', 'iiVI', 'major', 4, 3, 4, 'jazz', 'trade', 'Outline each chord. Target the 3rds: Eb over Cm7, A over F7, D over Bbmaj7.'),
  L('pocket-check', 'Pocket check', 'E', 98, 'funk', 'vamp', 'dorian', 2, 4, 1, 'funk', 'trade', 'Funk is rhythm first. Short, percussive notes, right in the pocket.'),
  L('sixteenths', 'Sixteenths', 'A', 104, 'funk', 'vamp', 'dorian', 1, 4, 2, 'funk', 'echo', 'One bar each. Copy my rhythm before you worry about notes.'),
  L('strut', 'Strut', 'E', 100, 'funk', 'blues12', 'mixolydian', 4, 2, 3, 'funk', 'trade', 'Dominant funk. Dig into the 3rd and the b7.'),
]

export const seedLessons = () =>
  seeds.map((lesson, i) =>
    normalizeLesson({
      ...lesson,
      seed: 101 + i * 17,
      turns: makeTurns(lesson.trade, FORMS[lesson.form].bars.length * lesson.choruses),
      backing: { kind: 'gen' },
      teacher: { kind: 'gen' },
      published: true,
      createdAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
    }),
  )

export const blankLesson = () =>
  normalizeLesson({
    id: crypto.randomUUID(),
    title: '',
    key: 'A',
    bpm: 90,
    style: 'shuffle',
    form: 'blues12',
    scale: 'minorBlues',
    trade: 4,
    choruses: 2,
    level: 1,
    path: 'blues',
    mode: 'trade',
    notes: '',
    published: false,
    seed: Math.floor(Math.random() * 100000),
  })
