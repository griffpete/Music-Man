import { Link } from 'react-router-dom'
import { FEELS } from '../music/theory.js'
import { unitFocus } from '../music/game.js'
import { CheckIcon, LockIcon } from './Icons'
import { Stars } from './Game'
import { GenreBadge, GenreGlyph, iconOf } from './GenreIcons'

const OFFSETS = [0, 56, 92, 56, 0, -56, -92, -56]
const STATUS = { done: 'Complete', current: 'In progress', locked: 'Locked' }

export const groupUnits = (path) =>
  [...new Set(path.map((n) => n.lesson.level))].map((level) => {
    const nodes = path.filter((n) => n.lesson.level === level)
    const status = nodes.every((n) => n.state === 'done') ? 'done' : nodes.some((n) => n.state !== 'locked') ? 'current' : 'locked'
    return { level, nodes, status }
  })

export default function PathTrack({ genre, path, empty, from }) {
  const units = groupUnits(path)
  const glyph = iconOf(genre)
  let index = 0

  return (
    <div className="path-track" style={{ '--c': genre.color, '--s': genre.shade }}>
      {units.map((unit, u) => {
        const offsets = unit.nodes.map(() => OFFSETS[index++ % OFFSETS.length])
        const lean = offsets.reduce((a, b) => a + b, 0)
        const side = lean > 0 ? 'left' : lean < 0 ? 'right' : u % 2 ? 'left' : 'right'
        return (
          <section key={unit.level} className={`unit is-${unit.status}`}>
            <div className="unit-head">
              <div>
                <span className="eyebrow">Unit {unit.level}</span>
                <h2>{genre.units[unit.level] || unitFocus(unit.nodes)}</h2>
              </div>
              <span className={`unit-status is-${unit.status}`}>{STATUS[unit.status]}</span>
              <GenreBadge genre={genre} size={40} />
            </div>
            <div className="nodes">
              <span className={`unit-mascot is-${side}`} aria-hidden="true">
                <GenreGlyph name={glyph} size={64} />
              </span>
              {unit.nodes.map(({ lesson, state, stars }, i) => (
                <div key={lesson.id} className={`node-wrap is-${state}`} style={{ transform: `translateX(${offsets[i]}px)` }}>
                  {state === 'current' && <span className="node-bubble">Start</span>}
                  <Link
                    to={`/lesson/${lesson.id}`}
                    state={from ? { from } : undefined}
                    className={`node is-${state}`}
                    aria-label={`${lesson.title}${state === 'locked' ? ', locked' : ''}`}
                  >
                    {state === 'locked' ? <LockIcon /> : state === 'done' ? <CheckIcon size={30} /> : <GenreGlyph name={glyph} size={34} />}
                  </Link>
                  <span className="node-title">{lesson.title}</span>
                  {state === 'done' ? <Stars count={stars} size={14} /> : <span className="node-meta">{lesson.key} · {FEELS[lesson.style].name}{lesson.mode === 'echo' ? ' · Echo' : ''}</span>}
                </div>
              ))}
            </div>
          </section>
        )
      })}
      {!path.length && <p className="muted center">{empty}</p>}
    </div>
  )
}
