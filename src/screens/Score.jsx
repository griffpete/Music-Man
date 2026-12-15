import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { DIMENSIONS } from '../music/theory.js'
import { SkillBars } from '../components/Bits'
import { PauseIcon, PlayIcon } from '../components/Icons'

const CIRCUMFERENCE = 2 * Math.PI * 100

export default function Score() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { lessons } = useLessons()
  const [hearing, setHearing] = useState(false)
  const take = useRef(null)

  useEffect(() => () => take.current?.pause(), [])

  if (!state?.result) return <Navigate to="/" replace />
  const { result, lessonId, from, takeUrl } = state
  const lesson = lessons.find((l) => l.id === lessonId)
  const siblings = lesson ? lessons.filter((l) => l.published && l.path === lesson.path).sort((a, b) => a.level - b.level) : []
  const next = siblings[siblings.findIndex((l) => l.id === lessonId) + 1]

  const skills = Object.entries(result.dims).map(([id, value]) => ({ id, name: DIMENSIONS[id], value }))

  const toggleTake = () => {
    if (!take.current) {
      take.current = new Audio(takeUrl)
      take.current.onended = () => setHearing(false)
    }
    if (hearing) take.current.pause()
    else take.current.play()
    setHearing(!hearing)
  }

  return (
    <section className="score">
      <div className="score-top">
        <div className="ring">
          <svg width="240" height="240" viewBox="0 0 240 240" aria-hidden="true">
            <circle cx="120" cy="120" r="100" fill="none" stroke="#1c1f27" strokeWidth="16" />
            <circle
              cx="120" cy="120" r="100" fill="none" stroke="var(--student)" strokeWidth="16" strokeLinecap="round"
              strokeDasharray={`${(result.overall / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            />
          </svg>
          <div className="ring-label">
            <h1 className={`grade-${result.grade}`}>{result.grade}</h1>
            <span className="muted" style={{ fontSize: 15 }}>{result.overall}%</span>
          </div>
        </div>
        <div className="score-side">
          <div className="xp">+{result.xp} XP</div>
          <SkillBars skills={skills} />
        </div>
      </div>

      <div className="tips">
        {result.tips.map((tip) => (
          <div key={tip} className="tip">
            <span className="avatar">H</span>
            <p>{tip}</p>
          </div>
        ))}
      </div>

      <div className="stats">
        <div className="stat"><strong>{result.total}</strong><span className="muted">Notes</span></div>
        <div className="stat"><strong style={{ color: 'var(--student)' }}>{result.good}</strong><span className="muted">Good notes</span></div>
        <div className="stat"><strong>{result.best}</strong><span className="muted">Best run</span></div>
      </div>

      <div className="turns">
        {result.turns.map((turn) => (
          <div key={turn.label} className="turn-row">
            <span className="muted">{turn.label}</span>
            <div className="turn-notes">
              {turn.notes.map((note, i) => (
                <span key={i} className={`note-chip${note.ok ? ' is-in' : ''}${note.chordTone ? ' is-tone' : ''}`}>{note.name}</span>
              ))}
            </div>
            <span className="turn-percent">{turn.echo !== null && turn.echo !== undefined ? `${turn.echo}%` : turn.percent === null ? '–' : `${turn.percent}%`}</span>
          </div>
        ))}
      </div>

      <div className="actions">
        {takeUrl && (
          <button type="button" className="pill lift" onClick={toggleTake}>
            {hearing ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
            Hear your take
          </button>
        )}
        <button type="button" className="pill is-primary lift" onClick={() => navigate(`/play/${lessonId}`, { state: { from, autoplay: true } })}>Again</button>
        {next && <button type="button" className="pill lift" onClick={() => navigate(`/lesson/${next.id}`)}>Next lesson</button>}
        <button type="button" className="pill lift" onClick={() => navigate(from || '/')}>Done</button>
      </div>
    </section>
  )
}
