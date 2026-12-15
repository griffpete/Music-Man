import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { createListener, engine, openMicrophone } from '../audio/engine'
import { createSegmenter, midiFromSamples } from '../audio/pitch'
import {
  BARS, KEY_PC, STUDENT, TEACHER, barDuration, chordName, inKey, leadNotes, relative, scoreSession, writeLines,
} from '../music/theory.js'
import NoteLane from '../components/NoteLane'
import BarStrip from '../components/BarStrip'
import Fretboard from '../components/Fretboard'
import { BackIcon, MicIcon, PauseIcon, PlayIcon } from '../components/Icons'

const COLORS = { [TEACHER]: 'var(--teacher)', [STUDENT]: 'var(--student)' }

export default function Player() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { lessons, status, draft, loadLessonAudio, recordScore } = useLessons()
  const lesson = id === 'preview' ? draft : lessons.find((l) => l.id === id)
  const backTo = location.state?.from || '/'

  const [audio, setAudio] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [now, setNow] = useState(0)
  const [mic, setMic] = useState('off')

  const events = useRef([])
  const startAt = useRef(0)
  const frame = useRef(null)
  const listener = useRef(null)
  const stream = useRef(null)
  const autoplayed = useRef(false)

  useEffect(() => {
    if (!lesson) return
    let alive = true
    setAudio(null)
    loadLessonAudio(lesson)
      .then((buffers) => alive && setAudio(buffers))
      .catch(() => alive && setAudio({ backing: null, teacher: null }))
    return () => {
      alive = false
    }
  }, [lesson, loadLessonAudio])

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current)
    engine.close()
    setPlaying(false)
  }, [])

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      engine.close()
      stream.current?.getTracks().forEach((track) => track.stop())
    },
    [],
  )

  const start = useCallback(() => {
    if (!lesson || !audio) return
    engine.open()
    const bar = barDuration(lesson.bpm)
    const total = BARS * bar
    const t0 = engine.now + 0.25 + bar
    startAt.current = t0
    engine.countIn(t0, lesson.bpm)

    if (audio.backing) engine.play(audio.backing, t0, lesson.backing.offset)
    else engine.band(t0, lesson.key, lesson.bpm)

    let teacherLines = []
    if (audio.teacher) {
      engine.play(audio.teacher, t0, lesson.teacher.offset)
      teacherLines = lesson.teacher.events || []
    } else if (!audio.backing) {
      teacherLines = writeLines(lesson, TEACHER, lesson.seed)
      teacherLines.forEach((e) => engine.lead(e, t0))
    }

    let studentLines = []
    if (!listener.current) {
      studentLines = writeLines(lesson, STUDENT, Math.floor(Math.random() * 1e9), 0.14)
      studentLines.forEach((e) => engine.lead(e, t0))
    }
    events.current = [...teacherLines, ...studentLines]

    const isOnset = createSegmenter(3)
    const tick = () => {
      const time = engine.now - t0
      if (listener.current && time >= 0 && lesson.turns[Math.floor(time / bar)] === STUDENT) {
        const midi = midiFromSamples(listener.current.read(), listener.current.sampleRate)
        if (isOnset(midi)) {
          const previous = events.current.filter((e) => e.who === STUDENT).pop()
          if (previous) previous.dur = Math.min(time - previous.t, 0.8)
          events.current.push({ t: time - 0.05, dur: 0.25, midi, who: STUDENT })
        }
      }
      if (time >= total + 0.4) {
        stop()
        const result = scoreSession(lesson, events.current)
        recordScore(lesson.id, result)
        navigate('/score', { state: { result, lessonId: id, from: backTo } })
        return
      }
      setNow(time)
      frame.current = requestAnimationFrame(tick)
    }
    setNow(-bar)
    setPlaying(true)
    frame.current = requestAnimationFrame(tick)
  }, [lesson, audio, id, backTo, navigate, stop, recordScore])

  useEffect(() => {
    if (location.state?.autoplay && audio && !autoplayed.current) {
      autoplayed.current = true
      start()
    }
  }, [audio, location.state, start])

  const toggleMic = async () => {
    if (mic === 'on') {
      stream.current?.getTracks().forEach((track) => track.stop())
      listener.current = null
      setMic('off')
      return
    }
    try {
      stream.current = await openMicrophone()
      listener.current = createListener(stream.current)
      setMic('on')
    } catch {
      setMic('blocked')
    }
  }

  if (!lesson) return status === 'loading' ? null : <Navigate to="/" replace />

  const pc = KEY_PC[lesson.key]
  const bar = barDuration(lesson.bpm)
  const started = playing && now >= 0
  const current = started ? Math.min(BARS - 1, Math.floor(now / bar)) : 0
  const chorus = Math.floor(current / 12)
  const span = 12 * bar
  const base = chorus * span
  const who = lesson.turns[current]

  const range = leadNotes(lesson.key)
  const low = range[0] - 3
  const high = range[range.length - 1] + 3
  const toY = (midi) => Math.max(4, Math.min(96, 100 - ((midi - low) / (high - low)) * 100))
  const colorOf = (e) => (e.who === TEACHER ? COLORS[TEACHER] : inKey(e.midi, pc) ? COLORS[STUDENT] : 'var(--outside)')

  const visible = started ? events.current.filter((e) => e.t <= now && e.t >= base && e.t < base + span) : []
  const notes = visible.map((e) => ({
    x: ((e.t - base) / span) * 100,
    y: toY(e.midi),
    w: Math.max(0.6, (Math.min(e.dur, now - e.t) / span) * 100),
    color: colorOf(e),
    fresh: now - e.t < 0.25,
  }))
  const guides = []
  for (let m = low; m <= high; m++) if (relative(m, pc) === 0) guides.push({ y: toY(m), label: lesson.key })

  const bars = Array.from({ length: 12 }, (_, i) => {
    const index = chorus * 12 + i
    return {
      chord: chordName(lesson.key, i),
      mine: lesson.turns[index] === STUDENT,
      current: started && index === current,
      fill: !started ? 0 : index < current ? 100 : index === current ? ((now - index * bar) / bar) * 100 : 0,
    }
  })

  const sounding = started ? events.current.filter((e) => e.t <= now && now <= e.t + e.dur + 0.06).pop() : null
  const active = sounding ? { midi: sounding.midi, color: colorOf(sounding) } : null

  const beat = !playing ? -1 : now < 0 ? Math.floor((now + bar) / (bar / 4)) : Math.floor((now % bar) / (bar / 4))
  const turnLabel = !playing ? 'Ready' : now < 0 ? String(4 - Math.max(0, beat)) : who === TEACHER ? 'Listen' : 'Your turn'
  const turnClass = started ? (who === TEACHER ? 'is-teacher' : 'is-student') : ''
  const beatColor = started ? COLORS[who] : 'var(--text)'
  const micLabel = mic === 'on' ? 'Listening' : mic === 'blocked' ? 'Mic blocked' : 'Use my guitar'

  return (
    <section className="player">
      <div className="player-head">
        <div className="player-title">
          <button type="button" className="icon-button lift" aria-label="Back" onClick={() => navigate(backTo)}>
            <BackIcon />
          </button>
          <h1>{lesson.title || 'Untitled lesson'}</h1>
          <span className="tag">{lesson.key} · {lesson.bpm} bpm · {lesson.style}</span>
        </div>
        <button type="button" className={`mic-toggle lift${mic === 'on' ? ' is-on' : ''}`} onClick={toggleMic} disabled={playing}>
          <MicIcon />
          {micLabel}
        </button>
      </div>

      <div className="panel stage">
        <div className="stage-top">
          <div>
            <div className="chord">{chordName(lesson.key, current % 12)}</div>
            <div className="beats">
              {[0, 1, 2, 3].map((k) => <span key={k} style={k === beat ? { background: beatColor } : undefined} />)}
            </div>
          </div>
          <div className={`turn ${turnClass}`}>{turnLabel}</div>
          <span className="chorus">{chorus + 1} / 2</span>
        </div>
        <NoteLane notes={notes} guides={guides} head={started ? ((now - base) / span) * 100 : null} />
        <BarStrip bars={bars} />
      </div>

      <div className="player-foot">
        <div className="panel">
          <Fretboard lessonKey={lesson.key} pc={pc} active={active} />
        </div>
        <div className="panel transport">
          <button
            type="button"
            className="round-button lift"
            style={{ width: 112, height: 112 }}
            aria-label={playing ? 'Stop' : 'Play'}
            disabled={!audio}
            onClick={playing ? stop : start}
          >
            {playing ? <PauseIcon size={34} /> : <PlayIcon size={34} />}
          </button>
          <div className="progress"><div style={{ width: `${started ? Math.min(100, (now / (BARS * bar)) * 100) : 0}%` }} /></div>
        </div>
      </div>
    </section>
  )
}
