import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { FEELS, FORMS, MODES, NOTE_NAMES, SCALES, TEACHER, chordAt, formLength, scaleNoteNames } from '../music/theory.js'
import { genrePath } from '../music/game.js'
import { GenreAvatar, Stars } from '../components/Game'
import Fretboard from '../components/Fretboard'
import { BackIcon, EditIcon, PlayIcon } from '../components/Icons'
import { LevelDots, LineChart } from '../components/Bits'
import JamList from '../components/JamList'
import { useJams } from '../state/useJams.js'

export default function Lesson() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { lessons, status, scores, bestScores, genreOf, isAdmin } = useLessons()
  const { jams, remove } = useJams(id)
  const lesson = lessons.find((l) => l.id === id)
  if (!lesson) return status === 'loading' ? null : <Navigate to="/" replace />

  const history = scores.filter((s) => s.lessonId === id).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
  const chords = Array.from({ length: formLength(lesson) }, (_, i) => chordAt(lesson, i))
  const unique = [...new Map(chords.map((c) => [c.name, c])).values()]
  const genre = genreOf(lesson.path)
  const node = genrePath(lessons, lesson.path, bestScores).find((n) => n.lesson.id === lesson.id)
  const locked = node?.state === 'locked'

  return (
    <section className="lesson">
      <div className="lesson-head">
        <button type="button" className="icon-button lift" aria-label="Back" onClick={() => navigate(`/?genre=${genre.id}`)}>
          <BackIcon />
        </button>
        <span className="eyebrow">{genre.name} · Unit {lesson.level}</span>
        {isAdmin && (
          <Link to={`/studio/${lesson.id}`} className="icon-button lift" aria-label="Edit in Studio" style={{ marginLeft: 'auto' }}>
            <EditIcon />
          </Link>
        )}
      </div>

      <div className="lesson-hero">
        <div className="lesson-badge" style={{ '--c': genre.color }}>
          <GenreAvatar genre={genre} size={150} ring={5} />
          <span className="lesson-key-chip">{lesson.key}</span>
        </div>
        <div className="lesson-intro">
          <h1>{lesson.title}</h1>
          <div className="meta-row">
            <LevelDots level={lesson.level} />
            <span className="muted">{FORMS[lesson.form].name} · {FEELS[lesson.style].name} · {lesson.bpm} bpm · {MODES[lesson.mode].name}</span>
          </div>
          {locked && <p className="lock-note">Finish the lesson before this one to unlock it, or jump ahead.</p>}
          {lesson.notes && (
            <blockquote className="hunter-note">
              <span className="avatar">H</span>
              <p>{lesson.notes}</p>
            </blockquote>
          )}
          <div className="actions">
            <Link to={`/play/${lesson.id}`} state={{ from: `/lesson/${lesson.id}` }} className="btn btn-color" style={{ '--c': genre.color, '--s': genre.shade }}><PlayIcon size={14} />{locked ? 'Jump ahead' : 'Start jam'}</Link>
            <Link to={`/play/${lesson.id}`} state={{ from: `/lesson/${lesson.id}`, listen: true }} className="btn btn-ghost">Listen first</Link>
          </div>
        </div>
      </div>

      <div className="lesson-grid">
        <div className="panel">
          <div className="panel-head">
            <h2>{SCALES[lesson.scale].name}</h2>
            <div className="chips">
              {scaleNoteNames(lesson).map((n, i) => <span key={n} className={`note-chip${i === 0 ? ' is-in' : ''}`}>{n}</span>)}
            </div>
          </div>
          <div className="scroll-x">
            <Fretboard lessonKey={lesson.key} scale={lesson.scale} />
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Changes</h2>
            <span className="muted">{lesson.choruses} × {formLength(lesson)} bars</span>
          </div>
          <div className="form-grid" style={{ gridTemplateColumns: `repeat(${Math.min(4, formLength(lesson))}, minmax(0, 1fr))` }}>
            {chords.map((chord, i) => (
              <span key={i} className={lesson.turns[i] === TEACHER ? 'is-teacher' : 'is-student'}>{chord.name}</span>
            ))}
          </div>
          <div className="targets">
            {unique.map((chord) => (
              <div key={chord.name} className="target">
                <strong>{chord.name}</strong>
                <span className="muted">3rd {chordToneName(chord, 1)} · 7th {chordToneName(chord, 3)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Your runs</h2>
            <Stars count={node?.stars || 0} size={18} />
          </div>
          <LineChart values={history.map((s) => s.overall ?? s.percent)} height={140} />
        </div>
      </div>

      {jams?.length > 0 && (
        <div className="panel">
          <div className="panel-head">
            <h2>Your jams</h2>
            <Link to="/jams" className="text-link">All jams</Link>
          </div>
          <JamList jams={jams} onDelete={remove} />
        </div>
      )}
    </section>
  )
}

const chordToneName = (chord, index) => NOTE_NAMES[chord.tones[index]]
