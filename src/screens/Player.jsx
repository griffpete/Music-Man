import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { createListener, engine, openMicrophone } from '../audio/engine'
import { createSegmenter, midiFromSamples } from '../audio/pitch.js'
import { saveJam } from '../storage/jams.js'
import {
  FEELS, MODES, STUDENT, TEACHER, barDuration, chordAt, formLength, isGoodNote, scoreSession, tabLine, writeLines,
} from '../music/theory.js'
import TabLane from '../components/TabLane'
import BarStrip from '../components/BarStrip'
import Fretboard from '../components/Fretboard'
import { BackIcon, MicIcon, PauseIcon, PlayIcon } from '../components/Icons'

const COLORS = { [TEACHER]: 'var(--teacher)', [STUDENT]: 'var(--student)' }
const TEMPOS = [0.7, 0.85, 1]

export default function Player() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { lessons, status, draft, loadLessonAudio, recordScore } = useLessons()
  const lesson = id === 'preview' ? draft : lessons.find((l) => l.id === id)
  const backTo = location.state?.from || (id === 'preview' ? '/studio' : `/lesson/${id}`)

  const [audio, setAudio] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [now, setNow] = useState(0)
  const [mic, setMic] = useState('off')
  const [rec, setRec] = useState(false)
  const [tempo, setTempo] = useState(1)
  const [hunterOn, setHunterOn] = useState(true)
  const [listenOnly, setListenOnly] = useState(Boolean(location.state?.listen))
  const [practiced, setPracticed] = useState(false)

  const events = useRef([])
  const frame = useRef(null)
  const listener = useRef(null)
  const stream = useRef(null)
  const recorder = useRef(null)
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
    if (recorder.current?.state === 'recording') {
      recorder.current.onstop = null
      recorder.current.stop()
    }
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

  const hasAudio = Boolean(audio && (audio.backing || audio.teacher))
  const key = lesson?.key
  const bpm = hasAudio || !lesson ? lesson?.bpm : Math.round(lesson.bpm * tempo)

  useEffect(() => {
    engine.setTeacherVolume(hunterOn ? 1 : 0)
  }, [hunterOn, playing])

  const start = useCallback(() => {
    if (!lesson || !audio) return
    engine.open()
    engine.setTeacherVolume(hunterOn ? 1 : 0)
    const bar = barDuration(bpm)
    const total = lesson.turns.length * bar
    const t0 = engine.now + 0.25 + bar
    engine.countIn(t0, bpm)

    if (audio.backing) engine.backing(audio.backing, lesson.backing, t0, lesson.turns.length, bpm)
    else engine.band(t0, lesson, key, bpm)

    let teacherLines = []
    if (audio.teacher) {
      engine.play(audio.teacher, t0, lesson.teacher.offset, engine.leadBus)
      teacherLines = lesson.teacher.events || []
    } else {
      teacherLines = writeLines(lesson, TEACHER, lesson.seed, { key, bpm, everyBar: listenOnly })
      teacherLines.forEach((e) => engine.lead(e, t0))
    }

    events.current = [...teacherLines]
    setPracticed(false)

    let takeUrl = null
    let takeBlob = null
    if (!listenOnly && rec && stream.current) {
      const chunks = []
      const take = new MediaRecorder(engine.mix(stream.current))
      take.ondataavailable = (e) => chunks.push(e.data)
      take.onstop = () => {
        takeBlob = new Blob(chunks, { type: take.mimeType })
        takeUrl = URL.createObjectURL(takeBlob)
      }
      take.start()
      recorder.current = take
    }

    const isOnset = createSegmenter(3)
    const finish = () => {
      if (listenOnly) {
        stop()
        setListenOnly(false)
        return
      }
      if (!listener.current) {
        stop()
        setPracticed(true)
        return
      }
      cancelAnimationFrame(frame.current)
      engine.close()
      setPlaying(false)
      const result = scoreSession(lesson, events.current, { key, bpm })
      const go = async () => {
        recordScore(lesson.id, result, { seconds: Math.round(total), key, bpm })
        let jamSaved = false
        if (takeBlob && id !== 'preview') {
          try {
            await saveJam({ lessonId: lesson.id, title: lesson.title, path: lesson.path, blob: takeBlob, seconds: total + bar, grade: result.grade, percent: result.percent, key, bpm })
            jamSaved = true
          } catch {
            jamSaved = false
          }
        }
        navigate('/score', { state: { result, lessonId: id, from: backTo, takeUrl, takeSeconds: total + bar, key, bpm, jamSaved } })
      }
      if (recorder.current?.state === 'recording') {
        recorder.current.addEventListener('stop', () => setTimeout(go, 0), { once: true })
        recorder.current.stop()
      } else go()
    }

    const tick = () => {
      const time = engine.now - t0
      if (listener.current && !listenOnly && time >= 0 && lesson.turns[Math.floor(time / bar)] === STUDENT) {
        const midi = midiFromSamples(listener.current.read(), listener.current.sampleRate)
        if (isOnset(midi)) {
          const previous = events.current.filter((e) => e.who === STUDENT).pop()
          if (previous) previous.dur = Math.min(time - previous.t, 0.8)
          events.current.push({ t: time - 0.05, dur: 0.25, midi, who: STUDENT })
        }
      }
      if (time >= total + 0.4) {
        finish()
        return
      }
      setNow(time)
      frame.current = requestAnimationFrame(tick)
    }
    setNow(-bar)
    setPlaying(true)
    frame.current = requestAnimationFrame(tick)
  }, [lesson, audio, key, bpm, hunterOn, listenOnly, rec, id, backTo, navigate, stop, recordScore])

  useEffect(() => {
    if ((location.state?.autoplay || location.state?.listen) && audio && !autoplayed.current) {
      autoplayed.current = true
      start()
    }
  }, [audio, location.state, start])

  const micOn = async () => {
    try {
      stream.current = await openMicrophone()
      listener.current = createListener(stream.current)
      setMic('on')
      return true
    } catch {
      setMic('blocked')
      return false
    }
  }

  const toggleMic = async () => {
    if (mic !== 'on') return micOn()
    stream.current?.getTracks().forEach((track) => track.stop())
    listener.current = null
    stream.current = null
    setMic('off')
    setRec(false)
  }

  const toggleRec = async () => {
    if (rec) return setRec(false)
    if (mic === 'on' || (await micOn())) setRec(true)
  }

  if (!lesson) return status === 'loading' ? null : <Navigate to="/" replace />

  const bar = barDuration(bpm)
  const totalBars = lesson.turns.length
  const started = playing && now >= 0
  const current = started ? Math.min(totalBars - 1, Math.floor(now / bar)) : 0
  const pageBars = formLength(lesson) * Math.max(1, Math.round(8 / formLength(lesson)))
  const page = Math.floor(current / pageBars)
  const pages = Math.ceil(totalBars / pageBars)
  const who = listenOnly ? TEACHER : lesson.turns[current]

  const colorOf = (e) =>
    e.who === TEACHER ? COLORS[TEACHER] : isGoodNote(e.midi, lesson, Math.floor(e.t / bar), key) ? COLORS[STUDENT] : 'var(--outside)'

  const view = bar * 2
  const head = 18
  const toX = (t) => head + ((t - now) / view) * 100
  const shown = playing ? now : 0
  const tabEvents = [TEACHER, STUDENT].flatMap((side) => {
    const line = events.current.filter((e) => e.who === side && (side === TEACHER || e.t <= now))
    const spots = tabLine(line, key, side === STUDENT)
    return line.map((e, i) => ({ e, i, pos: spots[i] }))
  })
  const tabNotes = !playing
    ? []
    : tabEvents
        .filter(({ e, pos }) => pos && toX(e.t) > -4 && toX(e.t) < 104)
        .map(({ e, i, pos }) => ({
          id: `${e.who}${i}`,
          x: toX(e.t),
          string: pos.string,
          fret: pos.fret,
          color: colorOf(e),
          state: e.t > now ? 'next' : now <= e.t + e.dur + 0.06 ? 'now' : 'done',
        }))
  const firstBar = Math.floor((shown - view * 0.2) / bar)
  const barsInView = Array.from({ length: 4 }, (_, k) => firstBar + k).filter((b) => b >= 0 && b <= totalBars)
  const tabLines = playing ? barsInView.map((b) => toX(b * bar)).filter((x) => x >= 0 && x <= 100) : []
  const yours = !playing || listenOnly
    ? []
    : barsInView
        .filter((b) => lesson.turns[b] === STUDENT)
        .map((b) => {
          const left = Math.max(0, toX(b * bar))
          return { bar: b, left, width: Math.min(100, toX((b + 1) * bar)) - left }
        })
        .filter((y) => y.width > 0)

  const bars = Array.from({ length: pageBars }, (_, i) => {
    const index = page * pageBars + i
    return {
      chord: index < totalBars ? chordAt(lesson, index, key).name : '',
      mine: !listenOnly && lesson.turns[index] === STUDENT,
      current: started && index === current,
      fill: !started ? 0 : index < current ? 100 : index === current ? ((now - index * bar) / bar) * 100 : 0,
    }
  })

  const chord = chordAt(lesson, current, key)
  const sounding = started ? events.current.filter((e) => e.t <= now && now <= e.t + e.dur + 0.06).pop() : null
  const active = sounding ? { midi: sounding.midi, color: colorOf(sounding) } : null

  const beat = !playing ? -1 : now < 0 ? Math.floor((now + bar) / (bar / 4)) : Math.floor((now % bar) / (bar / 4))
  const echoTurn = lesson.mode === 'echo' && who === STUDENT
  const turnLabel = !playing ? (listenOnly ? 'Listen' : 'Ready') : now < 0 ? String(4 - Math.max(0, beat)) : who === TEACHER ? 'Hunter' : echoTurn ? 'Play it back' : 'Your turn'
  const turnClass = started ? (who === TEACHER ? 'is-teacher' : 'is-student') : ''
  const beatColor = started ? COLORS[who] : 'var(--text)'
  const micLabel = mic === 'on' ? 'Listening' : mic === 'blocked' ? 'Mic blocked' : 'Use my guitar'
  const upcoming = started && current + 1 < totalBars ? chordAt(lesson, current + 1, key).name : ''
  const nextChord = upcoming !== chord.name ? upcoming : ''

  return (
    <section className="player">
      <div className="player-head">
        <div className="player-title">
          <button type="button" className="icon-button lift" aria-label="Back" onClick={() => navigate(backTo)}>
            <BackIcon />
          </button>
          <h1>{lesson.title || 'Untitled lesson'}</h1>
          <span className="tag">{key} · {bpm} bpm · {FEELS[lesson.style].name} · {MODES[lesson.mode].name}</span>
        </div>
        <div className="player-tools">
          <button type="button" className={`rec-toggle lift${rec ? ' is-on' : ''}${rec && playing && !listenOnly ? ' is-live' : ''}`} onClick={toggleRec} disabled={playing}>
            <span className="rec-dot" />
            {rec ? (playing && !listenOnly ? 'Recording' : 'Record on') : 'Record'}
          </button>
          <button type="button" className={`mic-toggle lift${mic === 'on' ? ' is-on' : ''}`} onClick={toggleMic} disabled={playing}>
            <MicIcon />
            {micLabel}
          </button>
        </div>
      </div>

      <div className="controls">
        <div className="control">
          <span className="field-label">Tempo</span>
          <div className="chips">
            {TEMPOS.map((t) => (
              <button key={t} type="button" className={`chip${tempo === t ? ' is-on' : ''}`} disabled={playing || hasAudio} onClick={() => setTempo(t)}>
                {Math.round(t * 100)}%
              </button>
            ))}
          </div>
        </div>
        <div className="control">
          <span className="field-label">Hunter</span>
          <div className="chips">
            <button type="button" className={`chip${hunterOn ? ' is-on' : ''}`} onClick={() => setHunterOn(true)}>On</button>
            <button type="button" className={`chip${!hunterOn ? ' is-on' : ''}`} onClick={() => setHunterOn(false)}>Muted</button>
          </div>
        </div>
        <div className="control">
          <span className="field-label">Mode</span>
          <div className="chips">
            <button type="button" className={`chip${!listenOnly ? ' is-on' : ''}`} disabled={playing} onClick={() => setListenOnly(false)}>Jam</button>
            <button type="button" className={`chip${listenOnly ? ' is-on' : ''}`} disabled={playing} onClick={() => setListenOnly(true)}>Listen</button>
          </div>
        </div>
      </div>

      <div className="panel stage">
        <div className="stage-top">
          <div>
            <div className="chord-row">
              <span className="chord">{chord.name}</span>
              {nextChord && <span className="chord-next">→ {nextChord}</span>}
            </div>
            <div className="beats">
              {[0, 1, 2, 3].map((k) => <span key={k} style={k === beat ? { background: beatColor } : undefined} />)}
            </div>
          </div>
          <div className={`turn ${turnClass}`}>{turnLabel}</div>
          <span className="chorus">{page + 1} / {pages}</span>
        </div>
        <TabLane notes={tabNotes} lines={tabLines} yours={yours} head={head} />
        {practiced && <p className="muted center">Turn on Use my guitar to get scored.</p>}
        <BarStrip bars={bars} />
      </div>

      <div className="player-foot">
        <div className="panel neck">
          <Fretboard lessonKey={key} scale={lesson.scale} chord={started ? chord : null} active={active} />
          <div className="neck-legend muted">
            <span><i className="fret-dot is-root" />Root</span>
            <span><i className="fret-dot is-tone" />{chord.name} tones</span>
            <span><i className="fret-dot is-scale" />Scale</span>
          </div>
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
          <div className="progress"><div style={{ width: `${started ? Math.min(100, (now / (totalBars * bar)) * 100) : 0}%` }} /></div>
        </div>
      </div>
    </section>
  )
}
