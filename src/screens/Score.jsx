import { Navigate, useLocation, useNavigate } from 'react-router-dom'

const CIRCUMFERENCE = 2 * Math.PI * 100

const verdict = (result) => {
  if (!result.total) return 'No notes heard'
  if (result.percent >= 90) return 'Locked in'
  if (result.percent >= 75) return 'Strong'
  if (result.percent >= 50) return 'Getting there'
  return 'Keep going'
}

export default function Score() {
  const navigate = useNavigate()
  const { state } = useLocation()
  if (!state?.result) return <Navigate to="/" replace />
  const { result, lessonId, from } = state

  return (
    <section className="score">
      <div className="ring">
        <svg width="240" height="240" viewBox="0 0 240 240" aria-hidden="true">
          <circle cx="120" cy="120" r="100" fill="none" stroke="#1c1f27" strokeWidth="16" />
          <circle
            cx="120" cy="120" r="100" fill="none" stroke="var(--student)" strokeWidth="16" strokeLinecap="round"
            strokeDasharray={`${(result.percent / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          />
        </svg>
        <div className="ring-label">
          <h1>{result.percent}%</h1>
          <span className="muted" style={{ fontSize: 15 }}>{verdict(result)}</span>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><strong>{result.total}</strong><span className="muted">Notes</span></div>
        <div className="stat"><strong style={{ color: 'var(--student)' }}>{result.good}</strong><span className="muted">In key</span></div>
        <div className="stat"><strong>{result.best}</strong><span className="muted">Best run</span></div>
      </div>

      <div className="turns">
        {result.turns.map((turn) => (
          <div key={turn.label} className="turn-row">
            <span className="muted">{turn.label}</span>
            <div className="turn-notes">
              {turn.notes.map((note, i) => (
                <span key={i} className={`note-chip${note.ok ? ' is-in' : ''}`}>{note.name}</span>
              ))}
            </div>
            <span className="turn-percent">{turn.percent === null ? '–' : `${turn.percent}%`}</span>
          </div>
        ))}
      </div>

      <div className="actions">
        <button type="button" className="pill is-primary lift" onClick={() => navigate(`/play/${lessonId}`, { state: { from, autoplay: true } })}>Again</button>
        <button type="button" className="pill lift" onClick={() => navigate(from || '/')}>Done</button>
      </div>
    </section>
  )
}
