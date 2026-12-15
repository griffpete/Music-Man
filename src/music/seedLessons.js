import { makeTurns } from './theory.js'

const seeds = [
  { id: 'shuffle-in-a', title: 'Shuffle in A', key: 'A', bpm: 96, style: 'Blues', trade: 4 },
  { id: 'texas-strut', title: 'Texas strut', key: 'E', bpm: 116, style: 'Blues', trade: 2 },
  { id: 'late-night', title: 'Late night', key: 'C', bpm: 72, style: 'Jazz', trade: 4 },
  { id: 'sunday-turn', title: 'Sunday turn', key: 'G', bpm: 84, style: 'Gospel', trade: 8 },
]

export const seedLessons = () =>
  seeds.map((lesson, i) => ({
    ...lesson,
    seed: 101 + i * 17,
    turns: makeTurns(lesson.trade),
    backing: { kind: 'gen' },
    teacher: { kind: 'gen' },
    createdAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
  }))

export const blankLesson = () => ({
  id: crypto.randomUUID(),
  title: '',
  key: 'A',
  bpm: 90,
  style: 'Blues',
  trade: 4,
  seed: Math.floor(Math.random() * 100000),
  turns: makeTurns(4),
  backing: { kind: 'gen' },
  teacher: { kind: 'gen' },
})
