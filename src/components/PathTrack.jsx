import { Link } from 'react-router-dom'
import { FEELS } from '../music/theory.js'
import { unitFocus } from '../music/game.js'
import { CheckIcon, EarIcon, LockIcon, PlayIcon } from './Icons'
import { GenreAvatar, Stars } from './Game'

const OFFSETS = [0, 56, 92, 56, 0, -56, -92, -56]

export default function PathTrack({ genre, path, empty }) {
  const units = [...new Set(path.map((n) => n.lesson.level))].map((level) => ({ level, nodes: path.filter((n) => n.lesson.level === level) }))
  let index = 0

  return (
    <div className="path-track">
      {units.map((unit) => (
        <div key={unit.level} className="unit">
          <div className="unit-head" style={{ '--c': genre.color }}>
            <div>
              <span className="eyebrow">Unit {unit.level}</span>
              <h2>{genre.units[unit.level] || unitFocus(unit.nodes)}</h2>
            </div>
            <GenreAvatar genre={genre} size={52} />
          </div>
          <div className="nodes">
            {unit.nodes.map(({ lesson, state, stars }) => {
              const offset = OFFSETS[index++ % OFFSETS.length]
              return (
                <div key={lesson.id} className={`node-wrap${state === 'current' ? ' is-current' : ''}`} style={{ transform: `translateX(${offset}px)`, '--c': genre.color }}>
                  {state === 'current' && <span className="node-bubble" style={{ color: genre.color }}>Start</span>}
                  <Link
                    to={`/lesson/${lesson.id}`}
                    className={`node is-${state}`}
                    style={{ '--c': genre.color, '--s': genre.shade }}
                    aria-label={`${lesson.title}${state === 'locked' ? ', locked' : ''}`}
                  >
                    {state === 'locked' ? <LockIcon /> : state === 'done' ? <CheckIcon /> : lesson.mode === 'echo' ? <EarIcon /> : <PlayIcon size={26} />}
                  </Link>
                  <span className="node-title">{lesson.title}</span>
                  {state === 'done' ? <Stars count={stars} size={14} /> : <span className="node-meta">{lesson.key} · {FEELS[lesson.style].name}{lesson.mode === 'echo' ? ' · Echo' : ''}</span>}
                </div>
              )
            })}
          </div>
        </div>
      ))}
      {!path.length && <p className="muted center">{empty}</p>}
    </div>
  )
}
