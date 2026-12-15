import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { store } from '../storage'
import { engine } from '../audio/engine'
import { transcribeTeacher } from '../audio/pitch.js'
import { seedLessons } from '../music/seedLessons.js'

const LessonsContext = createContext(null)
const SEEDED_KEY = `fours-seeded-${store.name}`

const newestFirst = (list) =>
  [...list].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))

export function LessonsProvider({ children }) {
  const [lessons, setLessons] = useState([])
  const [status, setStatus] = useState('loading')
  const [session, setSession] = useState({ user: null, isAdmin: false, ready: false })
  const [scores, setScores] = useState([])
  const [draft, setDraft] = useState(null)
  const buffers = useRef(new Map())

  const loadLessons = useCallback(async () => {
    try {
      let list = await store.listLessons()
      if (!list.length && store.seedsOnClient && !localStorage.getItem(SEEDED_KEY)) {
        list = seedLessons()
        await Promise.all(list.map((lesson) => store.saveLesson(lesson)))
        localStorage.setItem(SEEDED_KEY, '1')
      }
      setLessons(newestFirst(list))
      setStatus('ready')
    } catch {
      setLessons(newestFirst(seedLessons()))
      setStatus('offline')
    }
  }, [])

  const loadSession = useCallback(async () => {
    try {
      const next = await store.getSession()
      setSession({ ...next, ready: true })
      setScores(next.user ? await store.listScores() : [])
    } catch {
      setSession({ user: null, isAdmin: false, ready: true })
      setScores([])
    }
  }, [])

  useEffect(() => {
    loadLessons()
    loadSession()
    return store.onAuthChange(() => {
      loadSession()
      loadLessons()
    })
  }, [loadLessons, loadSession])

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
      const done = { ...lesson, title: lesson.title.trim() || 'Untitled lesson' }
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
      const done = await finalize({ ...lesson, published: true, createdAt: lesson.createdAt || new Date().toISOString() })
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
    async (lessonId, result) => {
      if (!session.user || !lessons.some((l) => l.id === lessonId)) return
      try {
        const saved = await store.saveScore({ lessonId, ...result })
        setScores((list) => [saved, ...list])
      } catch {
        return
      }
    },
    [session.user, lessons],
  )

  const bestScores = useMemo(() => {
    const best = {}
    scores.forEach((s) => {
      best[s.lessonId] = Math.max(best[s.lessonId] ?? 0, s.percent)
    })
    return best
  }, [scores])

  const auth = useMemo(
    () => ({
      signIn: (email, password) => store.signIn(email, password),
      signUp: (email, password) => store.signUp(email, password),
      signOut: () => store.signOut(),
    }),
    [],
  )

  const value = useMemo(
    () => ({
      lessons, status, draft, setDraft, saveLesson, deleteLesson, saveAudio, loadLessonAudio, finalize,
      session, auth, recordScore, bestScores, requiresAuth: store.requiresAuth, backend: store.name,
    }),
    [lessons, status, draft, saveLesson, deleteLesson, saveAudio, loadLessonAudio, finalize, session, auth, recordScore, bestScores],
  )

  return <LessonsContext.Provider value={value}>{children}</LessonsContext.Provider>
}

export const useLessons = () => useContext(LessonsContext)
