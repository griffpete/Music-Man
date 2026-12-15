import { Link } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { gradeFor, practiceStats } from '../music/theory.js'
import { achievements, genreSummary, playerLevel } from '../music/game.js'
import { FlameIcon, GradeBadge, LineChart, SkillBars } from '../components/Bits'
import { GenreAvatar } from '../components/Game'
import { BoltIcon, StarIcon, TrophyIcon } from '../components/Icons'

export default function Progress() {
  const { scores, lessons, bestScores, genres, genreOf } = useLessons()
  const stats = practiceStats(scores)
  const level = playerLevel(stats.xp)
  const summary = genreSummary(genres, lessons, scores, bestScores)
  const badges = achievements(scores, lessons, stats)
  const ordered = [...scores].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
  const recent = [...scores].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 8)
  const lessonOf = (id) => lessons.find((l) => l.id === id)

  return (
    <section className="page">
      <h1 className="page-title">Progress</h1>

      <div className="stat-tiles">
        <div className="stat-tile is-flame"><FlameIcon /><strong>{stats.streak}</strong><span>Day streak</span></div>
        <div className="stat-tile is-xp"><BoltIcon size={22} /><strong>{stats.xp}</strong><span>Total XP</span></div>
        <div className="stat-tile is-level"><strong>Lv {level.level}</strong><span>{level.into}/{level.needed} to next</span></div>
        <div className="stat-tile"><strong>{stats.minutes}</strong><span>Minutes played</span></div>
        <div className="stat-tile"><strong>{stats.sessions ? gradeFor(stats.average) : '–'}</strong><span>Average grade</span></div>
      </div>

      <h2 className="section-title">By genre</h2>
      <div className="genre-rows">
        {summary.map(({ genre, done, total, stars, maxStars, sessions, average }) => (
          <Link key={genre.id} to={`/?genre=${genre.id}`} className="genre-row" style={{ '--c': genre.color }}>
            <GenreAvatar genre={genre} size={56} />
            <div className="genre-row-body">
              <div className="genre-row-top">
                <strong>{genre.name}</strong>
                <span className="muted">{done}/{total} lessons · {sessions} sessions</span>
              </div>
              <div className="xp-track tinted"><div style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
            </div>
            <span className="genre-row-stars star-count"><StarIcon size={16} />{stars}/{maxStars}</span>
            <GradeBadge score={average} />
          </Link>
        ))}
      </div>

      <div className="two-col">
        <div className="card-box">
          <div className="box-head"><h2>Scores</h2><span className="muted">Last 30 runs</span></div>
          <LineChart values={ordered.slice(-30).map((s) => s.overall ?? s.percent)} />
        </div>
        <div className="card-box">
          <div className="box-head"><h2>Skills</h2><span className="muted">Last 10 runs</span></div>
          <SkillBars skills={stats.skills} />
        </div>
      </div>

      <h2 className="section-title">Achievements</h2>
      <div className="badge-grid">
        {badges.map((badge) => (
          <div key={badge.id} className={`badge-card${badge.earned ? ' is-earned' : ''}`}>
            <span className="badge-icon"><TrophyIcon size={26} /></span>
            <strong>{badge.name}</strong>
            <span className="muted">{badge.detail}</span>
            <div className="xp-track small"><div style={{ width: `${(badge.value / badge.goal) * 100}%` }} /></div>
          </div>
        ))}
      </div>

      <div className="card-box">
        <div className="box-head"><h2>Recent</h2></div>
        {!recent.length && <p className="muted">Nothing yet. <Link to="/" className="text-link">Start a jam</Link></p>}
        <div className="recent">
          {recent.map((s) => {
            const lesson = lessonOf(s.lessonId)
            return (
              <Link key={s.id} to={`/lesson/${s.lessonId}`} className="recent-row">
                {lesson ? <GenreAvatar genre={genreOf(lesson.path)} size={36} /> : <span />}
                <span>{lesson?.title || 'Removed lesson'}</span>
                <span className="muted">{s.key ? `${s.key} · ${s.bpm} bpm` : ''}</span>
                <span className="muted">{new Date(s.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                <GradeBadge score={s.overall ?? s.percent} />
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
