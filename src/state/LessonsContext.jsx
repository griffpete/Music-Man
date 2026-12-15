import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { store } from '../storage'
import { engine } from '../audio/engine'
import { transcribeTeacher } from '../audio/pitch.js'
import { seedLessons } from '../music/seedLessons.js'
import { normalizeLesson } from '../music/theory.js'
import { defaultGenres, fallbackGenre, normalizeGenre, sortGenres } from '../music/genres.js'

const LessonsContext = createContext(null)
const SEEDED_KEY = `jam-seeded-v4-${store.name}`
const GENRES_SEEDED_KEY = `jam-genres-seeded-${store.name}`
const ROLE_KEY = 'jam-role'

const newestFirst = (list) =>
  [...list].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))

export function LessonsProvider({ children }) {
  const [lessons, setLessons] = useState([])
  const [status, setStatus] = useState('loading')
  const [scores, setScores] = useState([])
  const [draft, setDraft] = useState(null)
  const [genres, setGenres] = useState(defaultGenres)
  const [role, setRoleState] = useState(() => localStorage.getItem(ROLE_KEY) || 'user')
  const buffers = useRef(new Map())

  const loadLessons = useCallback(async () => {
    try {
      let list = await store.listLessons()
      if (store.name === 'browser' && !localStorage.getItem(SEEDED_KEY)) {
        const seeds = seedLessons()
        await Promise.all(seeds.map((lesson) => store.saveLesson(lesson)))
        localStorage.setItem(SEEDED_KEY, '1')
        list = [...list.filter((l) => !seeds.some((seed) => seed.id === l.id)), ...seeds]
      }
      setLessons(newestFirst(list.map(normalizeLesson)))
      setStatus('ready')
    } catch {
      setLessons(newestFirst(seedLessons()))
      setStatus('offline')
    }
  }, [])

  const loadGenres = useCallback(async () => {
    try {
      let list = await store.listGenres()
      if (!list.length && !localStorage.getItem(GENRES_SEEDED_KEY)) {
        list = defaultGenres()
        await Promise.all(list.map((genre) => store.saveGenre(genre)))
        localStorage.setItem(GENRES_SEEDED_KEY, '1')
      }
      setGenres(sortGenres(list.map(normalizeGenre)))
    } catch {
      setGenres(defaultGenres())
    }
  }, [])

  useEffect(() => {
    loadLessons()
    loadGenres()
    store.listScores().then(setScores).catch(() => setScores([]))
  }, [loadLessons, loadGenres])

  const getBuffer = useCallback(async (audioId) => {
    if (!audioId) return null
    if (!buffers.current.has(audioId)) {
      const blob = await store.loadAudio(audioId)
      buffers.current.set(audioId, await engine.decode(await blob.arrayBuffer()))
    }
    return buffers.current.get(audioId)
  }, [])

  const saveAudio = useCallback(async (blob, buffer) => {
    const audioId = await store.saveAudio(blob)
    buffers.current.set(audioId, buffer)
    return audioId
  }, [])

  const loadLessonAudio = useCallback(
    async (lesson) => ({
      backing: await getBuffer(lesson.backing.audioId),
      teacher: await getBuffer(lesson.teacher.audioId),
    }),
    [getBuffer],
  )

  const finalize = useCallback(
    async (lesson) => {
      const done = normalizeLesson({ ...lesson, title: lesson.title.trim() || 'Untitled lesson' })
      if (done.teacher.audioId) {
        const buffer = await getBuffer(done.teacher.audioId)
        done.teacher = { ...done.teacher, events: transcribeTeacher(buffer, done.teacher.offset || 0, done) }
      }
      return done
    },
    [getBuffer],
  )

  const saveLesson = useCallback(
    async (lesson) => {
      const done = await finalize({ ...lesson, createdAt: lesson.createdAt || new Date().toISOString() })
      await store.saveLesson(done)
      setLessons((list) => newestFirst([done, ...list.filter((l) => l.id !== done.id)]))
      return done
    },
    [finalize],
  )

  const deleteLesson = useCallback(async (id) => {
    await store.deleteLesson(id)
    setLessons((list) => list.filter((l) => l.id !== id))
  }, [])

  const placeLessons = useCallback(async (changed) => {
    await Promise.all(changed.map((lesson) => store.saveLesson(lesson)))
    const byId = Object.fromEntries(changed.map((l) => [l.id, l]))
    setLessons((list) => list.map((l) => byId[l.id] || l))
  }, [])

  const saveGenre = useCallback(async (genre) => {
    const done = normalizeGenre(genre)
    await store.saveGenre(done)
    setGenres((list) => sortGenres([...list.filter((g) => g.id !== done.id), done]))
    return done
  }, [])

  const orderGenres = useCallback(async (ordered) => {
    const placed = ordered.map((g, position) => ({ ...g, position }))
    await Promise.all(placed.map((g) => store.saveGenre(g)))
    setGenres(placed)
  }, [])

  const deleteGenre = useCallback(async (id) => {
    const doomed = lessons.filter((l) => l.path === id)
    await Promise.all(doomed.map((l) => store.deleteLesson(l.id)))
    await store.deleteGenre(id)
    setLessons((list) => list.filter((l) => l.path !== id))
    setGenres((list) => list.filter((g) => g.id !== id))
  }, [lessons])

  const genreOf = useCallback((id) => genres.find((g) => g.id === id) || fallbackGenre(id), [genres])

  const setRole = useCallback((next) => {
    localStorage.setItem(ROLE_KEY, next)
    setRoleState(next)
  }, [])

  const recordScore = useCallback(
    async (lessonId, result, context) => {
      if (!lessons.some((l) => l.id === lessonId)) return
      try {
        const saved = await store.saveScore({
          lessonId,
          percent: result.percent,
          overall: result.overall,
          grade: result.grade,
          xp: result.xp,
          breakdown: result.dims,
          seconds: context.seconds,
          key: context.key,
          bpm: context.bpm,
          total: result.total,
          good: result.good,
          best: result.best,
          turns: result.turns.map(({ label, percent }) => ({ label, percent })),
          createdAt: new Date().toISOString(),
        })
        setScores((list) => [saved, ...list])
      } catch {
        return
      }
    },
    [lessons],
  )

  const bestScores = useMemo(() => {
    const best = {}
    scores.forEach((s) => {
      best[s.lessonId] = Math.max(best[s.lessonId] ?? 0, s.overall ?? s.percent)
    })
    return best
  }, [scores])

  const value = useMemo(
    () => ({
      lessons, status, draft, setDraft, saveLesson, deleteLesson, saveAudio, loadLessonAudio, finalize,
      scores, recordScore, bestScores, backend: store.name,
      genres, genreOf, saveGenre, orderGenres, deleteGenre, placeLessons, role, setRole, isAdmin: role === 'admin',
    }),
    [lessons, status, draft, saveLesson, deleteLesson, saveAudio, loadLessonAudio, finalize, scores, recordScore, bestScores, genres, genreOf, saveGenre, orderGenres, deleteGenre, placeLessons, role, setRole],
  )

  return <LessonsContext.Provider value={value}>{children}</LessonsContext.Provider>
}

export const useLessons = () => useContext(LessonsContext)
