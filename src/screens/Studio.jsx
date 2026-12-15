import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { engine, openMicrophone } from '../audio/engine'
import { peaksOf, transcribeTeacher } from '../audio/pitch'
import { FEELS, FORMS, KEYS, MODES, PATHS, SCALES, STUDENT, TEACHER, barDuration, chordAt, makeTurns, normalizeLesson } from '../music/theory.js'
import { LevelDots } from '../components/Bits'
import { blankLesson } from '../music/seedLessons'
import AudioLane from '../components/AudioLane'
import { PlayIcon, PlusIcon, TrashIcon } from '../components/Icons'

const TEACHER_LANE = 'teacher'

const copyLesson = (lesson) => ({ ...lesson, turns: [...lesson.turns], backing: { ...lesson.backing }, teacher: { ...lesson.teacher } })

export default function Studio() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { lessons, status, draft, setDraft, saveLesson, deleteLesson, saveAudio, loadLessonAudio, finalize } = useLessons()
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
    if (lane === 'backing') engine.click(t0, draft.bpm, draft.turns.length)
    else if (draft.backing.audioId) {
      const { backing } = await loadLessonAudio(draft)
      if (backing) engine.play(backing, t0, draft.backing.offset)
    } else engine.band(t0, draft, draft.key, draft.bpm)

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
    timer.current = setTimeout(stopRecording, (offset + draft.turns.length * bar + 0.4) * 1000)
    setRecording(lane)
    say(lane === 'backing' ? 'Recording to a click. Headphones on.' : 'Recording over the band. Headphones on.')
  }

  const tryIt = async () => {
    stopRecording()
    setDraft(await finalize(draft))
    navigate('/play/preview', { state: { from: `/studio/${draft.id}` } })
  }

  const save = (published) => async () => {
    setBusy(true)
    try {
      const saved = await saveLesson({ ...draft, published })
      setDraft(null)
      navigate(published ? `/lesson/${saved.id}` : '/studio', { state: { fresh: saved.id } })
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

  const reshape = (patch) => setDraft((d) => {
    const next = { ...d, ...patch }
    const total = FORMS[next.form].bars.length * next.choruses
    return normalizeLesson({ ...next, trade: next.trade || 4, turns: makeTurns(next.trade || 4, total) })
  })

  const toggleBar = (index) => {
    const turns = [...draft.turns]
    turns[index] = turns[index] === TEACHER ? STUDENT : TEACHER
    update({ turns, trade: 0 })
  }

  const locked = busy || Boolean(recording)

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
              <small className="muted">{lesson.published ? `${lesson.bpm} bpm · ${FEELS[lesson.style].name}` : 'Draft'}</small>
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
                <div className="chips key-grid">
                  {KEYS.map((key) => (
                    <button key={key} type="button" className={`chip is-key lift${draft.key === key ? ' is-on' : ''}`} onClick={() => update({ key })}>{key}</button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="field-label">Tempo</span>
                <div className="tempo">
                  <input type="range" min="50" max="220" value={draft.bpm} aria-label="Tempo" onChange={(e) => update({ bpm: Number(e.target.value) })} />
                  <strong>{draft.bpm}</strong>
                </div>
                <span className="field-label">Level</span>
                <div className="chips">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <button key={level} type="button" className={`chip lift${draft.level === level ? ' is-on' : ''}`} onClick={() => update({ level })}>{level}</button>
                  ))}
                </div>
              </div>
            </div>

            <div className="fields">
              <Choice label="Form" options={FORMS} value={draft.form} onPick={(form) => reshape({ form })} />
              <Choice label="Feel" options={FEELS} value={draft.style} onPick={(style) => update({ style })} />
              <Choice label="Scale" options={SCALES} value={draft.scale} onPick={(scale) => update({ scale })} />
              <Choice label="Mode" options={MODES} value={draft.mode} onPick={(mode) => update({ mode })} />
              <Choice label="Path" options={Object.fromEntries(PATHS.map((p) => [p.id, p]))} value={draft.path} onPick={(path) => update({ path })} />
            </div>

            <label className="field">
              <span className="field-label">Note to students</span>
              <textarea className="text-area" rows={2} value={draft.notes} placeholder="What should they listen for?" onChange={(e) => update({ notes: e.target.value })} />
            </label>

            <div className="field">
              <div className="section-head">
                <span className="field-label">Who plays when</span>
                <div className="chips">
                  {[1, 2, 3, 4, 5, 6].map((count) => (
                    <button key={count} type="button" className={`chip lift${draft.choruses === count ? ' is-on' : ''}`} aria-label={`${count} choruses`} onClick={() => reshape({ choruses: count })}>{count}×</button>
                  ))}
                  <span className="divider" />
                  {[1, 2, 4, 8].map((size) => (
                    <button key={size} type="button" className={`chip lift${draft.trade === size ? ' is-on' : ''}`} onClick={() => reshape({ trade: size })}>Trade {size}s</button>
                  ))}
                </div>
              </div>
              <div className="turn-map" style={{ gridTemplateColumns: `repeat(${Math.min(12, FORMS[draft.form].bars.length)}, minmax(0, 1fr))` }}>
                {draft.turns.map((who, i) => (
                  <button
                    key={i}
                    type="button"
                    className="lift"
                    aria-label={`Bar ${i + 1}: ${who === TEACHER ? 'Hunter' : 'student'}`}
                    style={{ background: who === TEACHER ? 'var(--teacher)' : 'var(--student)' }}
                    onClick={() => toggleBar(i)}
                  >
                    {chordAt(draft, i).name}
                  </button>
                ))}
              </div>
              <div className="meta-row">
                <LevelDots level={draft.level} />
                <span className="muted">{draft.turns.length} bars · {Math.round((draft.turns.length * barDuration(draft.bpm)) / 6) / 10} min</span>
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
                <button type="button" className="pill lift" onClick={save(false)} disabled={locked}>Save draft</button>
                <button type="button" className="pill is-primary lift" onClick={save(true)} disabled={locked}>Publish</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function Choice({ label, options, value, onPick }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="chips">
        {Object.entries(options).map(([id, option]) => (
          <button key={id} type="button" className={`chip lift${value === id ? ' is-on' : ''}`} onClick={() => onPick(id)}>{option.name}</button>
        ))}
      </div>
    </div>
  )
}
