import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { practiceStats } from '../music/theory.js'
import { DAILY_GOAL, achievements, playerLevel, todayXp } from '../music/game.js'
import { BoltIcon, StarIcon, TrophyIcon } from './Icons'
import { FlameIcon } from './Bits'

export function GenreAvatar({ genre, size = 64, ring }) {
  const [failed, setFailed] = useState(false)
  return (
    <span
      className="avatar-photo"
      style={{ width: size, height: size, background: genre.color, boxShadow: ring ? `0 0 0 4px #fff, 0 0 0 ${4 + ring}px ${genre.color}` : undefined }}
    >
      {genre.image && !failed && <img src={genre.image} alt="" loading="lazy" onError={() => setFailed(true)} />}
      {(!genre.image || failed) && <span className="avatar-letter" style={{ fontSize: size * 0.42 }}>{genre.name[0]}</span>}
    </span>
  )
}

export function Stars({ count, size = 16 }) {
  return (
    <span className="stars" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= count ? 'is-on' : ''}><StarIcon size={size} /></span>
      ))}
    </span>
  )
}

export function Ring({ value, size = 64, stroke = 8, color = 'var(--green)', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="ring-mini" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${Math.min(1, value) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-mini-label">{children}</span>
    </span>
  )
}

export function Rail() {
  const { scores, lessons } = useLessons()
  const stats = practiceStats(scores)
  const level = playerLevel(stats.xp)
  const today = todayXp(scores)
  const badges = achievements(scores, lessons, stats)
  const upcoming = badges.filter((b) => !b.earned).slice(0, 3)
  const earned = badges.filter((b) => b.earned).length

  return (
    <aside className="rail">
      <div className="rail-stats">
        <span className="rail-stat is-flame" title="Day streak"><FlameIcon />{stats.streak}</span>
        <span className="rail-stat is-xp" title="Total XP"><BoltIcon />{stats.xp}</span>
        <span className="rail-stat is-level" title="Player level">Lv {level.level}</span>
      </div>

      <div className="rail-card">
        <div className="rail-card-head">
          <h3>Daily goal</h3>
          <span className="muted">{Math.min(today, DAILY_GOAL)}/{DAILY_GOAL} XP</span>
        </div>
        <div className="goal">
          <Ring value={today / DAILY_GOAL} size={72} color="var(--gold)">
            <BoltIcon size={22} />
          </Ring>
          <p>{today >= DAILY_GOAL ? 'Goal hit. Hunter is proud.' : `${DAILY_GOAL - today} XP to go today.`}</p>
        </div>
      </div>

      <div className="rail-card">
        <div className="rail-card-head">
          <h3>Level {level.level}</h3>
          <span className="muted">{level.into}/{level.needed} XP</span>
        </div>
        <div className="xp-track"><div style={{ width: `${level.progress * 100}%` }} /></div>
      </div>

      <div className="rail-card">
        <div className="rail-card-head">
          <h3>Achievements</h3>
          <Link to="/progress" className="text-link">{earned}/{badges.length}</Link>
        </div>
        <div className="badge-list">
          {upcoming.map((badge) => (
            <div key={badge.id} className="badge-row">
              <span className="badge-icon"><TrophyIcon size={20} /></span>
              <div>
                <strong>{badge.name}</strong>
                <div className="xp-track small"><div style={{ width: `${(badge.value / badge.goal) * 100}%` }} /></div>
              </div>
              <span className="muted">{badge.value}/{badge.goal}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
