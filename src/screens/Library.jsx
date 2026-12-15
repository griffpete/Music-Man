import { Link, useLocation } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { FEELS, FORMS, MODES, PATHS, practiceStats } from '../music/theory.js'
import { PlayIcon } from '../components/Icons'
import { FlameIcon, GradeBadge, LevelDots } from '../components/Bits'

const DONE = 70

function upNext(lessons, bestScores, scores) {
  const ordered = PATHS.flatMap((path) => lessons.filter((l) => l.path === path.id).sort((a, b) => a.level - b.level))
  const open = ordered.find((l) => (bestScores[l.id] ?? 0) < DONE)
  if (open) return open
  const last = scores[0] && lessons.find((l) => l.id === scores[0].lessonId)
  return last || ordered[0]
}

export default function Library() {
  const { lessons, status, bestScores, scores } = useLessons()
  const fresh = useLocation().state?.fresh
  const published = lessons.filter((l) => l.published)
  const next = published.length ? upNext(published, bestScores, scores) : null
  const stats = practiceStats(scores)

  return (
    <section className="home">
      <div className="home-head">
        <h1>Ready to trade?</h1>
        <div className="home-stats">
          <span className="stat-chip is-hot"><FlameIcon />{stats.streak} day streak</span>
          <span className="stat-chip">{stats.minutes} min played</span>
          <span className="stat-chip">{stats.xp} XP</span>
        </div>
      </div>

      {status === 'offline' && <p className="banner">Can't reach storage. Showing starter lessons.</p>}

      {next && (
        <div className="next panel">
          <span className="next-key">{next.key}</span>
          <div className="next-body">
            <span className="eyebrow">Up next · {PATHS.find((p) => p.id === next.path)?.name}</span>
            <h2>{next.title}</h2>
            <p className="next-note">“{next.notes || 'Trade some bars with me.'}”</p>
            <div className="meta-row">
              <LevelDots level={next.level} />
              <span className="muted">{FORMS[next.form].name} · {FEELS[next.style].name} · {next.bpm} bpm</span>
            </div>
          </div>
          <div className="next-actions">
            <Link to={`/play/${next.id}`} className="round-button lift" aria-label={`Jam ${next.title}`} style={{ width: 84, height: 84 }}>
              <PlayIcon size={28} />
            </Link>
            <Link to={`/lesson/${next.id}`} className="text-link">Details</Link>
          </div>
        </div>
      )}

      {PATHS.map((path) => {
        const items = published.filter((l) => l.path === path.id).sort((a, b) => a.level - b.level)
        if (!items.length) return null
        const done = items.filter((l) => (bestScores[l.id] ?? 0) >= DONE).length
        return (
          <div key={path.id} className="path">
            <div className="path-head">
              <h2>{path.name}</h2>
              <div className="path-progress">
                <span className="muted">{done}/{items.length}</span>
                <div className="skill-track"><div style={{ width: `${(done / items.length) * 100}%` }} /></div>
              </div>
            </div>
            <div className="cards">
              {items.map((lesson) => (
                <Link key={lesson.id} to={`/lesson/${lesson.id}`} className={`card lift${fresh === lesson.id ? ' is-fresh' : ''}`}>
                  <div className="card-top">
                    <span className="card-key">{lesson.key}</span>
                    <div className="card-badges">
                      {lesson.mode === 'echo' && <span className="mode-tag">{MODES.echo.name}</span>}
                      <GradeBadge score={bestScores[lesson.id]} />
                    </div>
                  </div>
                  <div className="card-map">
                    {lesson.turns.map((who, i) => (
                      <span key={i} style={{ height: 8 + ((i * 7 + lesson.seed) % 15), background: who === 'T' ? 'var(--teacher)' : 'var(--student)' }} />
                    ))}
                  </div>
                  <div className="card-foot">
                    <div>
                      <span className="card-title">{lesson.title}</span>
                      <span className="muted">{FEELS[lesson.style].name} · {lesson.bpm} bpm</span>
                    </div>
                    <LevelDots level={lesson.level} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}
