import { Link, useLocation } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { EditIcon, PlayIcon } from '../components/Icons'

export default function Library() {
  const { lessons, status, bestScores } = useLessons()
  const fresh = useLocation().state?.fresh

  return (
    <section className="library">
      <div className="library-head">
        <h1>Trade with Hunter.</h1>
        <div className="legend">
          <span><i className="swatch" style={{ background: 'var(--teacher)' }} />Hunter</span>
          <span><i className="swatch" style={{ background: 'var(--student)' }} />You</span>
        </div>
      </div>
      {status === 'offline' && <p className="banner">Can't reach storage. Showing starter lessons.</p>}
      <div className="cards" style={{ marginTop: 28 }}>
        {lessons.map((lesson) => (
          <article key={lesson.id} className={`card${fresh === lesson.id ? ' is-fresh' : ''}`}>
            <div className="card-top">
              <span className="card-key">{lesson.key}</span>
              <Link to={`/studio/${lesson.id}`} className="icon-button lift" aria-label={`Edit ${lesson.title}`} style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--bg)', color: 'var(--muted)' }}>
                <EditIcon />
              </Link>
            </div>
            <div className="card-map">
              {lesson.turns.map((who, i) => (
                <span key={i} style={{ height: 10 + ((i * 7 + lesson.seed) % 17), background: who === 'T' ? 'var(--teacher)' : 'var(--student)' }} />
              ))}
            </div>
            <div className="card-foot">
              <div>
                <span className="card-title">{lesson.title}</span>
                <span className="muted">{lesson.bpm} bpm · {lesson.style}</span>
                {bestScores[lesson.id] !== undefined && <span className="best"> · Best {bestScores[lesson.id]}%</span>}
              </div>
              <Link to={`/play/${lesson.id}`} className="round-button lift" aria-label={`Play ${lesson.title}`} style={{ width: 52, height: 52 }}>
                <PlayIcon />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
