import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { engine, openMicrophone } from '../audio/engine'
import { peaksOf, transcribeTeacher } from '../audio/pitch'
import { BARS, FEELS, KEYS, STUDENT, TEACHER, barDuration, chordName, makeTurns } from '../music/theory.js'
import { blankLesson } from '../music/seedLessons'
import AudioLane from '../components/AudioLane'
import Account from './Account'
import { PlayIcon, PlusIcon, TrashIcon } from '../components/Icons'

const TEACHER_LANE = 'teacher'

const copyLesson = (lesson) => ({ ...lesson, turns: [...lesson.turns], backing: { ...lesson.backing }, teacher: { ...lesson.teacher } })

export default function Studio() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { lessons, status, draft, setDraft, saveLesson, deleteLesson, saveAudio, loadLessonAudio, finalize, requiresAuth, session } = useLessons()
  const [recording, setRecording] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState({ text: '', bad: false })
  const [armed, setArmed] = useState(false)
  const recorder = useRef(null)
  const timer = useRef(null)

  const latestDraft = useRef(draft)
  latestDraft.current = draft

  useEffect(() => {
    setArmed(false)
    if (!id) {
      setDraft(null)
      return
    }
    if (latestDraft.current?.id === id) return
    const lesson = lessons.find((l) => l.id === id)
    if (lesson) setDraft(copyLesson(lesson))
    else if (status !== 'loading') navigate('/studio', { replace: true })
  }, [id, lessons, status, setDraft, navigate])

  const startNew = () => {
    const lesson = blankLesson()
    latestDraft.current = lesson
    setDraft(lesson)
    navigate(`/studio/${lesson.id}`)
  }

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      if (recorder.current?.state === 'recording') recorder.current.stop()
      engine.close()
    },
    [],
  )

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }))
  const say = (text, bad = false) => setNote({ text, bad })

  const attach = async (lane, blob, buffer, name, offset, kind) => {
    say(lane === TEACHER_LANE ? 'Reading notes…' : 'Saving…')
    try {
      const audioId = await saveAudio(blob, buffer)
      setDraft((d) => {
        const source = { kind, name, audioId, offset, peaks: peaksOf(buffer) }
        if (lane === TEACHER_LANE) source.events = transcribeTeacher(buffer, offset, d)
        return { ...d, [lane]: source }
      })
      say('')
    } catch {
      say('Could not save that audio.', true)
    }
  }

  const upload = (lane) => async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const buffer = await engine.decode(await file.arrayBuffer())
      await attach(lane, file, buffer, file.name, 0, 'file')
    } catch {
      say('That file could not be read.', true)
    }
    setBusy(false)
  }

  const stopRecording = () => {
    clearTimeout(timer.current)
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }

  const record = (lane) => async () => {
    if (recording) {
      stopRecording()
      return
    }
    let stream
    try {
      stream = await openMicrophone()
    } catch {
      say('Microphone is blocked. Allow it in the browser or upload a file.', true)
      return
    }
    const bar = barDuration(draft.bpm)
    const chunks = []
    const mediaRecorder = new MediaRecorder(stream)
    mediaRecorder.ondataavailable = (e) => chunks.push(e.data)

    engine.open()
    mediaRecorder.start()
    const startedAt = engine.now
    const t0 = startedAt + 0.2 + bar
    const offset = t0 - startedAt
    engine.countIn(t0, draft.bpm)
    if (lane === 'backing') engine.click(t0, draft.bpm)
    else if (draft.backing.audioId) {
      const { backing } = await loadLessonAudio(draft)
      if (backing) engine.play(backing, t0, draft.backing.offset)
    } else engine.band(t0, draft.key, draft.bpm)

    mediaRecorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop())
      engine.close()
      setRecording(null)
      setBusy(true)
      try {
        const blob = new Blob(chunks, { type: mediaRecorder.mimeType })
        const buffer = await engine.decode(await blob.arrayBuffer())
        const name = `Take ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
        await attach(lane, blob, buffer, name, offset, 'rec')
      } catch {
        say('Recording could not be saved.', true)
      }
      setBusy(false)
    }
    recorder.current = mediaRecorder
    timer.current = setTimeout(stopRecording, (offset + BARS * bar + 0.4) * 1000)
    setRecording(lane)
    say(lane === 'backing' ? 'Recording to a click. Headphones on.' : 'Recording over the band. Headphones on.')
  }

  const tryIt = async () => {
    stopRecording()
    setDraft(await finalize(draft))
    navigate('/play/preview', { state: { from: `/studio/${draft.id}` } })
  }

  const publish = async () => {
    setBusy(true)
    try {
      const saved = await saveLesson(draft)
      setDraft(null)
      navigate('/', { state: { fresh: saved.id } })
    } catch {
      say('Could not publish. Check the storage connection.', true)
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!armed) {
      setArmed(true)
      return
    }
    const exists = lessons.some((l) => l.id === draft.id)
    if (exists) await deleteLesson(draft.id)
    setDraft(null)
    navigate('/studio')
  }

  const toggleBar = (index) => {
    const turns = [...draft.turns]
    turns[index] = turns[index] === TEACHER ? STUDENT : TEACHER
    update({ turns, trade: 0 })
  }

  const locked = busy || Boolean(recording)

  if (requiresAuth && !session.isAdmin) {
    if (!session.ready) return null
    if (!session.user) return <Account title="Studio" />
    return <div className="panel empty">This account can't edit lessons.</div>
  }

  return (
    <section className="studio">
      <aside className="studio-list">
        <button type="button" className="new-lesson lift" onClick={startNew}>
          <PlusIcon />
          New lesson
        </button>
        {lessons.map((lesson) => (
          <button
            key={lesson.id}
            type="button"
            className={`list-item lift${draft?.id === lesson.id ? ' is-active' : ''}`}
            onClick={() => navigate(`/studio/${lesson.id}`)}
          >
            <b>{lesson.key}</b>
            <span>
              {lesson.title}
              <small className="muted">{lesson.bpm} bpm · {lesson.style}</small>
            </span>
          </button>
        ))}
      </aside>

      <div className="editor">
        {!draft ? (
          <div className="panel empty">Pick a lesson or start a new one.</div>
        ) : (
          <div className="panel editor-panel">
            <label>
              <span className="visually-hidden">Lesson name</span>
              <input className="title-input" value={draft.title} placeholder="Name this lesson" onChange={(e) => update({ title: e.target.value })} />
            </label>

            <div className="fields">
              <div className="field">
                <span className="field-label">Key</span>
                <div className="chips">
                  {KEYS.map((key) => (
                    <button key={key} type="button" className={`chip is-key lift${draft.key === key ? ' is-on' : ''}`} onClick={() => update({ key })}>{key}</button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="field-label">Tempo</span>
                <div className="tempo">
                  <input type="range" min="60" max="160" value={draft.bpm} aria-label="Tempo" onChange={(e) => update({ bpm: Number(e.target.value) })} />
                  <strong>{draft.bpm}</strong>
                </div>
              </div>
              <div className="field">
                <span className="field-label">Feel</span>
                <div className="chips">
                  {FEELS.map((style) => (
                    <button key={style} type="button" className={`chip lift${draft.style === style ? ' is-on' : ''}`} onClick={() => update({ style })}>{style}</button>
                  ))}
                </div>
              </div>
            </div>

            <div className="field">
              <div className="section-head">
                <span className="field-label">Who plays when</span>
                <div className="chips">
                  {[2, 4, 8].map((size) => (
                    <button key={size} type="button" className={`chip lift${draft.trade === size ? ' is-on' : ''}`} onClick={() => update({ trade: size, turns: makeTurns(size) })}>Trade {size}s</button>
                  ))}
                </div>
              </div>
              <div className="turn-map">
                {draft.turns.map((who, i) => (
                  <button
                    key={i}
                    type="button"
                    className="lift"
                    aria-label={`Bar ${i + 1}: ${who === TEACHER ? 'Hunter' : 'student'}`}
                    style={{ background: who === TEACHER ? 'var(--teacher)' : 'var(--student)' }}
                    onClick={() => toggleBar(i)}
                  >
                    {chordName(draft.key, i).replace('7', '')}
                  </button>
                ))}
              </div>
            </div>

            <AudioLane
              label="Band"
              color="var(--text)"
              source={draft.backing}
              generatedName="Generated band"
              recordName="Record"
              recording={recording === 'backing'}
              disabled={locked}
              onGenerated={() => update({ backing: { kind: 'gen' } })}
              onUpload={upload('backing')}
              onRecord={record('backing')}
            />
            <AudioLane
              label="Hunter"
              color="var(--teacher)"
              source={draft.teacher}
              generatedName="Auto lines"
              recordName="Record over band"
              recording={recording === TEACHER_LANE}
              disabled={locked}
              onGenerated={() => update({ teacher: { kind: 'gen' } })}
              onUpload={upload(TEACHER_LANE)}
              onRecord={record(TEACHER_LANE)}
            />

            {note.text && <p className={`note${note.bad ? ' is-bad' : ''}`}>{note.text}</p>}

            <div className="editor-actions">
              <button type="button" className={`pill lift danger${armed ? ' is-armed' : ''}`} onClick={remove} disabled={locked}>
                <TrashIcon />
                {armed ? 'Delete?' : 'Delete'}
              </button>
              <div>
                <button type="button" className="pill lift" onClick={tryIt} disabled={locked}>
                  <PlayIcon size={14} />
                  Try it
                </button>
                <button type="button" className="pill is-primary lift" onClick={publish} disabled={locked}>Publish</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
