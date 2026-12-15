import { Link } from 'react-router-dom'
import { MODES } from '../music/theory.js'
import { unitFocus } from '../music/game.js'
import { CheckIcon, LockIcon, PlayIcon } from './Icons'
import { Stars } from './Game'

const STATUS = { done: 'Complete', current: 'In progress', locked: 'Locked' }

export const groupUnits = (path) =>
  [...new Set(path.map((n) => n.lesson.level))].map((level) => {
    const nodes = path.filter((n) => n.lesson.level === level)
    const status = nodes.every((n) => n.state === 'done') ? 'done' : nodes.some((n) => n.state !== 'locked') ? 'current' : 'locked'
    return { level, nodes, status }
  })

export default function PathTrack({ genre, path, empty, from }) {
  const units = groupUnits(path)

  return (
    <div className="path-track">
      {units.map((unit) => (
        <section key={unit.level} className={`unit is-${unit.status}`}>
          <div className="unit-head">
            <h2>Unit {unit.level} · {genre.units[unit.level] || unitFocus(unit.nodes)}</h2>
            <span className={`unit-status is-${unit.status}`}>{STATUS[unit.status]}</span>
          </div>
          <div className="unit-list">
            {unit.nodes.map(({ lesson, state, stars }) => (
              <Link key={lesson.id} to={`/lesson/${lesson.id}`} state={from ? { from } : undefined} className={`lesson-row is-${state}`}>
                <span className="lesson-row-icon">
                  {state === 'done' ? <CheckIcon size={14} /> : state === 'current' ? <PlayIcon size={11} /> : <LockIcon size={13} />}
                </span>
                <span className="lesson-row-title">{lesson.title}</span>
                <span className="lesson-row-meta">{lesson.key} · {MODES[lesson.mode].name}</span>
                <span className="lesson-row-meta is-bpm">{lesson.bpm} bpm</span>
                <span className="lesson-row-end">
                  {state === 'done' ? <Stars count={stars} size={14} /> : state === 'current' ? <span className="start-link">Start</span> : null}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
      {!path.length && <p className="muted center">{empty}</p>}
    </div>
  )
}
