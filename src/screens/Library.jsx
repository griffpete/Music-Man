import { Link, useSearchParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { FEELS, GENRES, genreOf } from '../music/theory.js'
import { UNIT_NAMES, genrePath, genreSummary } from '../music/game.js'
import { CheckIcon, EarIcon, LockIcon, PlayIcon } from '../components/Icons'
import { GenreAvatar, Rail, Stars } from '../components/Game'

const OFFSETS = [0, 56, 92, 56, 0, -56, -92, -56]

export default function Library() {
  const { lessons, status, bestScores, scores } = useLessons()
  const [params, setParams] = useSearchParams()
  const summary = genreSummary(lessons, scores, bestScores)
  const lastPlayed = scores[0] && lessons.find((l) => l.id === scores[0].lessonId)
  const genre = genreOf(params.get('genre') || lastPlayed?.path || 'blues')
  const path = genrePath(lessons, genre.id, bestScores)
  const info = summary.find((s) => s.genre.id === genre.id)
  const units = [...new Set(path.map((n) => n.lesson.level))].map((level) => ({ level, nodes: path.filter((n) => n.lesson.level === level) }))
  let index = 0

  return (
    <div className="with-rail">
      <section className="learn">
        <div className="genre-tabs" role="tablist" aria-label="Genres">
          {summary.map(({ genre: g, done, total }) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={g.id === genre.id}
              className={`genre-tab${g.id === genre.id ? ' is-active' : ''}`}
              onClick={() => setParams({ genre: g.id })}
            >
              <GenreAvatar genre={g} size={56} ring={g.id === genre.id ? 3 : 0} />
              <span>{g.name}</span>
              <small>{done}/{total}</small>
            </button>
          ))}
        </div>

        {status === 'offline' && <p className="banner">Can't reach storage. Showing starter lessons.</p>}

        <div className="genre-banner" style={{ '--c': genre.color, '--s': genre.shade }}>
          <div>
            <span className="eyebrow light">{genre.name} path</span>
            <h1>{genre.tagline}</h1>
            <div className="banner-meta">
              <Stars count={3} size={14} />
              <span>{info.stars}/{info.maxStars} stars</span>
              <span>·</span>
              <span>{info.done}/{info.total} lessons</span>
            </div>
          </div>
          {info.current && (
            <Link to={`/play/${info.current.id}`} state={{ from: `/?genre=${genre.id}` }} className="btn btn-white">
              <PlayIcon size={14} />
              Continue
            </Link>
          )}
        </div>

        <div className="path-track">
          {units.map((unit) => (
            <div key={unit.level} className="unit">
              <div className="unit-head" style={{ '--c': genre.color }}>
                <div>
                  <span className="eyebrow">Unit {unit.level}</span>
                  <h2>{UNIT_NAMES[unit.level - 1] || 'Unit'}</h2>
                </div>
                <GenreAvatar genre={genre} size={52} />
              </div>
              <div className="nodes">
                {unit.nodes.map((node) => {
                  const offset = OFFSETS[index++ % OFFSETS.length]
                  const { lesson, state, stars } = node
                  return (
                    <div key={lesson.id} className="node-wrap" style={{ transform: `translateX(${offset}px)` }}>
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
          {!path.length && <p className="muted center">No {genre.name.toLowerCase()} lessons yet. Hunter can add some in Studio.</p>}
        </div>

        <p className="credit">
          Photos from Unsplash:{' '}
          {GENRES.map((g, i) => (
            <span key={g.id}>
              <a href={g.creditUrl} target="_blank" rel="noreferrer">{g.credit}</a>
              {i < GENRES.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
      </section>
      <Rail />
    </div>
  )
}
