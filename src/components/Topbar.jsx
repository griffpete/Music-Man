import { useState } from 'react'
import { useLessons } from '../state/LessonsContext'
import { applyTheme, readTheme } from '../state/theme.js'
import { practiceStats } from '../music/theory.js'
import { DAILY_GOAL, playerLevel, todayXp } from '../music/game.js'
import { FlameIcon } from './Bits'
import { Ring } from './Game'
import { MoonIcon, SunIcon } from './Icons'
import Account from './Account'

export default function Topbar() {
  const { scores } = useLessons()
  const [theme, setTheme] = useState(readTheme)
  const stats = practiceStats(scores)
  const today = todayXp(scores)
  const level = playerLevel(stats.xp)

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  return (
    <div className="topbar">
      <div className="topbar-stats">
        <span className="top-stat is-flame" title="Day streak"><FlameIcon /><strong>{stats.streak}</strong> day streak</span>
        <span className="top-stat" title="Daily goal">
          <Ring value={today / DAILY_GOAL} size={22} stroke={4} color="var(--accent)" />
          <strong>{Math.min(today, DAILY_GOAL)}</strong> / {DAILY_GOAL} XP today
        </span>
        <span className="top-stat" title="Player level">Level <strong>{level.level}</strong></span>
      </div>
      <div className="topbar-actions">
        <button type="button" className="icon-button theme-toggle" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
        <Account />
      </div>
    </div>
  )
}
