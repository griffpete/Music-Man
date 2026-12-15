import { SCALES } from './theory.js'

export const DAILY_GOAL = 60

export const starsFor = (best) => (best === undefined || best === null ? 0 : best >= 90 ? 3 : best >= 75 ? 2 : best >= 60 ? 1 : 0)

export function playerLevel(xp) {
  let level = 1
  let floor = 0
  let step = 100
  while (xp >= floor + step) {
    floor += step
    level++
    step = 100 + (level - 1) * 50
  }
  return { level, into: xp - floor, needed: step, progress: (xp - floor) / step }
}

export function todayXp(scores, now = new Date()) {
  const today = now.toDateString()
  return scores.filter((s) => new Date(s.createdAt).toDateString() === today).reduce((sum, s) => sum + (s.xp || 0), 0)
}

export const unitLessons = (lessons, genreId, level) =>
  lessons
    .filter((l) => l.path === genreId && l.level === level)
    .sort((a, b) => (a.position ?? 1e6) - (b.position ?? 1e6) || String(a.createdAt).localeCompare(String(b.createdAt)))

export function genrePath(lessons, genreId, bestScores) {
  const items = lessons.filter((l) => l.published && l.path === genreId).sort((a, b) => a.level - b.level || (a.position ?? 1e6) - (b.position ?? 1e6) || String(a.createdAt).localeCompare(String(b.createdAt)))
  let open = true
  let currentFound = false
  return items.map((lesson) => {
    const best = bestScores[lesson.id]
    const stars = starsFor(best)
    const state = stars > 0 ? 'done' : open ? 'current' : 'locked'
    if (state === 'current') {
      if (currentFound) return { lesson, stars, best, state: 'locked' }
      currentFound = true
    }
    if (stars === 0) open = false
    return { lesson, stars, best, state }
  })
}

export function genreSummary(genres, lessons, scores, bestScores) {
  return genres.map((genre) => {
    const path = genrePath(lessons, genre.id, bestScores)
    const ids = new Set(path.map((n) => n.lesson.id))
    const runs = scores.filter((s) => ids.has(s.lessonId))
    return {
      genre,
      total: path.length,
      done: path.filter((n) => n.state === 'done').length,
      stars: path.reduce((sum, n) => sum + n.stars, 0),
      maxStars: path.length * 3,
      xp: runs.reduce((sum, s) => sum + (s.xp || 0), 0),
      sessions: runs.length,
      average: runs.length ? Math.round(runs.reduce((sum, s) => sum + (s.overall ?? s.percent ?? 0), 0) / runs.length) : null,
      current: path.find((n) => n.state === 'current')?.lesson || null,
    }
  })
}

export function achievements(scores, lessons, stats) {
  const byId = Object.fromEntries(lessons.map((l) => [l.id, l]))
  const genresPlayed = new Set(scores.map((s) => byId[s.lessonId]?.path).filter(Boolean))
  const best = Math.max(0, ...scores.map((s) => s.overall ?? s.percent ?? 0))
  const echoBest = Math.max(0, ...scores.map((s) => s.breakdown?.echo ?? 0))
  const list = [
    { id: 'first', name: 'First jam', detail: 'Finish any lesson', value: Math.min(1, scores.length), goal: 1 },
    { id: 'streak3', name: 'On a roll', detail: 'Play 3 days in a row', value: Math.min(3, stats.streak), goal: 3 },
    { id: 'sessions10', name: 'Woodshedder', detail: 'Finish 10 sessions', value: Math.min(10, scores.length), goal: 10 },
    { id: 'explorer', name: 'Explorer', detail: 'Play 3 genres', value: Math.min(3, genresPlayed.size), goal: 3 },
    { id: 'echo', name: 'Good ears', detail: 'Score 90+ on Echo', value: echoBest >= 90 ? 1 : 0, goal: 1 },
    { id: 'srank', name: 'S rank', detail: 'Get an S on any lesson', value: best >= 95 ? 1 : 0, goal: 1 },
    { id: 'minutes60', name: 'Hour in', detail: 'Play 60 minutes', value: Math.min(60, stats.minutes), goal: 60 },
  ]
  return list.map((a) => ({ ...a, earned: a.value >= a.goal }))
}

export const unitFocus = (nodes) => {
  const parts = [...new Set(nodes.map(({ lesson }) => `${lesson.key} ${SCALES[lesson.scale].name.toLowerCase()}`))]
  return parts.join(' + ')
}
