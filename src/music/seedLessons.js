import { makeTurns, normalizeLesson, FORMS } from './theory.js'

const seeds = [
  {
    id: 'shuffle-in-a', title: 'Shuffle in A', key: 'A', bpm: 96, style: 'shuffle', form: 'blues12', scale: 'minorBlues',
    trade: 4, choruses: 2, level: 1, path: 'blues', mode: 'trade',
    notes: 'Five notes, one box. Answer me with short phrases and land on A when your turn ends.',
  },
  {
    id: 'echo-the-master', title: 'Echo the master', key: 'A', bpm: 84, style: 'shuffle', form: 'blues12', scale: 'minorPent',
    trade: 2, choruses: 2, level: 1, path: 'blues', mode: 'echo',
    notes: 'I play two bars, you play them back. Ears first, fingers second.',
  },
  {
    id: 'texas-strut', title: 'Texas strut', key: 'E', bpm: 116, style: 'shuffle', form: 'blues12', scale: 'minorBlues',
    trade: 2, choruses: 2, level: 2, path: 'blues', mode: 'trade',
    notes: 'Quick trades. Grab one idea from my two bars and bend it your way.',
  },
  {
    id: 'sweet-side', title: 'Sweet side', key: 'G', bpm: 84, style: 'shuffle', form: 'blues12', scale: 'majorBlues',
    trade: 4, choruses: 2, level: 2, path: 'blues', mode: 'trade',
    notes: 'Major blues. Lean on the 6th and slide into the 3rd for that sweet sound.',
  },
  {
    id: 'highway', title: 'Highway', key: 'A', bpm: 128, style: 'rock', form: 'blues12', scale: 'minorPent',
    trade: 4, choruses: 2, level: 1, path: 'groove', mode: 'trade',
    notes: 'Big, simple, loud. Bend into the root and hold it.',
  },
  {
    id: 'pocket-check', title: 'Pocket check', key: 'E', bpm: 98, style: 'funk', form: 'vamp', scale: 'dorian',
    trade: 2, choruses: 4, level: 2, path: 'groove', mode: 'trade',
    notes: 'Funk is rhythm first. Short, percussive notes, right in the pocket.',
  },
  {
    id: 'late-night', title: 'Late night', key: 'C', bpm: 120, style: 'swing', form: 'jazzBlues', scale: 'mixolydian',
    trade: 4, choruses: 2, level: 3, path: 'jazz', mode: 'trade',
    notes: 'Jazz blues. Hit the 3rd of every chord the moment it changes.',
  },
  {
    id: 'minor-mood', title: 'Minor mood', key: 'D', bpm: 132, style: 'swing', form: 'minorBlues', scale: 'dorian',
    trade: 4, choruses: 2, level: 3, path: 'jazz', mode: 'trade',
    notes: 'Minor blues. The 6th of dorian is your secret color.',
  },
  {
    id: 'two-five-one', title: 'Two five one', key: 'Bb', bpm: 140, style: 'swing', form: 'iiVI', scale: 'major',
    trade: 4, choruses: 3, level: 4, path: 'jazz', mode: 'trade',
    notes: 'Outline each chord. Target the 3rds: Eb over Cm7, A over F7, D over Bbmaj7.',
  },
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
