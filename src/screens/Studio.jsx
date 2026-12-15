import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { engine, openMicrophone } from '../audio/engine'
import { peaksOf, transcribeTeacher } from '../audio/pitch'
import { encodeWav, findDownbeat, fitLoop, mono } from '../audio/loop.js'
import { FEELS, FORMS, KEYS, MODES, SCALES, STUDENT, TEACHER, barDuration, chordAt, formLength, makeTurns, normalizeLesson } from '../music/theory.js'
import { LevelDots } from '../components/Bits'
import AudioLane from '../components/AudioLane'
import { BackIcon, PlayIcon, TrashIcon } from '../components/Icons'
import { GenreAvatar } from '../components/Game'

const TEACHER_LANE = 'teacher'

const copyLesson = (lesson) => ({ ...lesson, turns: [...lesson.turns], backing: { ...lesson.backing }, teacher: { ...lesson.teacher } })

export default function Studio() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { lessons, status, draft, setDraft, saveLesson, deleteLesson, saveAudio, loadLessonAudio, finalize, genres, genreOf } = useLessons()
  const [recording, setRecording] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState({ text: '', bad: false })
  const [armed, setArmed] = useState(false)
  const [loopBars, setLoopBars] = useState(1)
  const recorder = useRef(null)
  const timer = useRef(null)

  const latestDraft = useRef(draft)
  latestDraft.current = draft

  useEffect(() => {
    setArmed(false)
    if (latestDraft.current?.id === id) return
    const lesson = lessons.find((l) => l.id === id)
    if (lesson) setDraft(copyLesson(lesson))
    else if (status !== 'loading') navigate('/studio', { replace: true })
  }, [id, lessons, status, setDraft, navigate])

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

  const attach = async (lane, blob, buffer, name, offset, kind, extra = {}) => {
    say(lane === TEACHER_LANE ? 'Reading notes…' : 'Saving…')
    try {
      const audioId = await saveAudio(blob, buffer)
      setDraft((d) => {
        const source = { kind, name, audioId, offset, peaks: peaksOf(buffer), ...extra }
        if (lane === TEACHER_LANE) source.events = transcribeTeacher(buffer, offset, d)
        return { ...d, [lane]: source }
      })
      say('')
    } catch (error) {
      say(`Could not save that audio${error?.message ? `: ${error.message}` : '.'}`, true)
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
    const looping = lane === 'backing'
    const length = looping ? loopBars : draft.turns.length
    if (looping) engine.click(t0, draft.bpm, loopBars)
    else if (draft.backing.audioId) {
      const { backing } = await loadLessonAudio(draft)
      if (backing) engine.backing(backing, draft.backing, t0, draft.turns.length, draft.bpm)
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
        if (looping) {
          const data = mono(buffer)
          const start = findDownbeat(data, buffer.sampleRate, offset)
          const samples = fitLoop(data, buffer.sampleRate, start, length * bar)
          const loop = engine.bufferFrom(samples, buffer.sampleRate)
          const wav = new Blob([encodeWav(samples, buffer.sampleRate)], { type: 'audio/wav' })
          await attach(lane, wav, loop, `${name} · ${length} bar loop`, 0, 'rec', { loop: length })
          engine.open()
          engine.backing(loop, { loop: length }, engine.now + 0.1, Math.max(4, length * 2), draft.bpm)
          say(`Trimmed to ${length} bar${length > 1 ? 's' : ''}. Looping it back.`)
        } else {
          await attach(lane, blob, buffer, name, offset, 'rec')
        }
      } catch {
        say('Recording could not be saved.', true)
      }
      setBusy(false)
    }
    recorder.current = mediaRecorder
    timer.current = setTimeout(stopRecording, (offset + length * bar + (looping ? 0.3 : 0.4)) * 1000)
    setRecording(lane)
    say(looping ? `Recording ${length} bar${length > 1 ? 's' : ''} to a click. Headphones on.` : 'Recording over the band. Headphones on.')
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
      navigate(`/studio?genre=${saved.path}`)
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
    navigate(`/studio?genre=${draft.path}`)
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

  if (!draft) return null

  const genre = genreOf(draft.path)
  const unitCount = Math.max(1, ...lessons.filter((l) => l.path === draft.path && l.id !== draft.id).map((l) => l.level)) + 1
  const back = () => {
    stopRecording()
    setDraft(null)
    navigate(`/studio?genre=${draft.path}`)
  }

  return (
    <section className="studio">
      <div className="studio-top">
        <button type="button" className="icon-button lift" aria-label="Back to path" onClick={back}>
          <BackIcon />
        </button>
        <GenreAvatar genre={genre} size={40} />
        <span className="eyebrow" style={{ color: genre.color }}>{genre.name} · Unit {draft.level}</span>
        {!draft.published && <span className="tag">Draft</span>}
      </div>
      <div className="editor">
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
                <span className="field-label">Unit</span>
                <div className="chips">
                  {Array.from({ length: Math.max(unitCount, draft.level) }, (_, i) => i + 1).map((level) => (
                    <button key={level} type="button" className={`chip lift${draft.level === level ? ' is-on' : ''}`} onClick={() => update({ level, position: null })}>{level}</button>
                  ))}
                </div>
              </div>
            </div>

            <div className="fields">
              <Choice label="Form" options={FORMS} value={draft.form} onPick={(form) => reshape({ form })} />
              <Choice label="Feel" options={FEELS} value={draft.style} onPick={(style) => update({ style })} />
              <Choice label="Scale" options={SCALES} value={draft.scale} onPick={(scale) => update({ scale })} />
              <Choice label="Mode" options={MODES} value={draft.mode} onPick={(mode) => update({ mode })} />
              <Choice label="Genre" options={Object.fromEntries(genres.map((g) => [g.id, g]))} value={draft.path} onPick={(path) => update({ path, position: null })} />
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

            <div className="loop-pick">
              <span className="field-label">Record a loop</span>
              <div className="chips">
                {[...new Set([1, 2, 4, formLength(draft)])].map((n) => (
                  <button key={n} type="button" className={`chip${loopBars === n ? ' is-on' : ''}`} disabled={locked} onClick={() => setLoopBars(n)}>
                    {n === formLength(draft) ? `Whole form · ${n}` : `${n} bar${n > 1 ? 's' : ''}`}
                  </button>
                ))}
              </div>
            </div>
            <AudioLane
              label="Band"
              color="var(--text)"
              source={draft.backing}
              generatedName="Generated band"
              recordName={`Record ${loopBars} bar loop`}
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
