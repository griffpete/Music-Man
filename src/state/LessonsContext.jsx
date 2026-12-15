import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { store } from '../storage'
import { engine } from '../audio/engine'
import { transcribeTeacher } from '../audio/pitch.js'
import { seedLessons } from '../music/seedLessons.js'
import { normalizeLesson } from '../music/theory.js'

const LessonsContext = createContext(null)
const SEEDED_KEY = `jam-seeded-v2-${store.name}`

const newestFirst = (list) =>
  [...list].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))

export function LessonsProvider({ children }) {
  const [lessons, setLessons] = useState([])
  const [status, setStatus] = useState('loading')
  const [scores, setScores] = useState([])
  const [draft, setDraft] = useState(null)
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

  useEffect(() => {
    loadLessons()
    store.listScores().then(setScores).catch(() => setScores([]))
  }, [loadLessons])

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
    }),
    [lessons, status, draft, saveLesson, deleteLesson, saveAudio, loadLessonAudio, finalize, scores, recordScore, bestScores],
  )

  return <LessonsContext.Provider value={value}>{children}</LessonsContext.Provider>
}

export const useLessons = () => useContext(LessonsContext)
