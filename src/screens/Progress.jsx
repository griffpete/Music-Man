import { Link } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { PATHS, gradeFor, practiceStats } from '../music/theory.js'
import { FlameIcon, GradeBadge, LineChart, SkillBars, Stat } from '../components/Bits'

export default function Progress() {
  const { scores, lessons, bestScores } = useLessons()
  const stats = practiceStats(scores)
  const ordered = [...scores].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
  const recent = [...scores].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 8)
  const titleOf = (id) => lessons.find((l) => l.id === id)?.title || 'Removed lesson'

  return (
    <section className="progress-page">
      <h1>Progress</h1>

      <div className="stats wide">
        <Stat value={<span className="flame"><FlameIcon />{stats.streak}</span>} label="Day streak" accent="var(--teacher)" />
        <Stat value={stats.minutes} label="Minutes" />
        <Stat value={stats.sessions} label="Sessions" />
        <Stat value={stats.sessions ? gradeFor(stats.average) : '–'} label="Average" accent="var(--student)" />
      </div>

      <div className="progress-grid">
        <div className="panel">
          <div className="panel-head"><h2>Scores</h2><span className="muted">{stats.xp} XP</span></div>
          <LineChart values={ordered.slice(-30).map((s) => s.overall ?? s.percent)} />
        </div>
        <div className="panel">
          <div className="panel-head"><h2>Skills</h2><span className="muted">Last 10</span></div>
          <SkillBars skills={stats.skills} />
        </div>
      </div>

      <div className="progress-grid">
        <div className="panel">
          <div className="panel-head"><h2>Paths</h2></div>
          <div className="path-list">
            {PATHS.map((path) => {
              const items = lessons.filter((l) => l.published && l.path === path.id)
              if (!items.length) return null
              const done = items.filter((l) => (bestScores[l.id] ?? 0) >= 70).length
              return (
                <div key={path.id} className="skill">
                  <span className="muted">{path.name}</span>
                  <div className="skill-track"><div style={{ width: `${(done / items.length) * 100}%` }} /></div>
                  <strong>{done}/{items.length}</strong>
                </div>
              )
            })}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><h2>Recent</h2></div>
          {!recent.length && <p className="muted">Nothing yet. <Link to="/" className="text-link">Start a jam</Link></p>}
          <div className="recent">
            {recent.map((s) => (
              <Link key={s.id} to={`/lesson/${s.lessonId}`} className="recent-row">
                <GradeBadge score={s.overall ?? s.percent} />
                <span>{titleOf(s.lessonId)}</span>
                <span className="muted">{s.key ? `${s.key} · ${s.bpm} bpm` : ''}</span>
                <span className="muted">{new Date(s.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
