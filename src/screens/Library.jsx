import { Link, useSearchParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { genrePath, genreSummary } from '../music/game.js'
import { ArrowIcon, EditIcon } from '../components/Icons'
import PathTrack, { groupUnits } from '../components/PathTrack'
import { GenreAvatar } from '../components/Game'
import { GenreBadge } from '../components/GenreIcons'

export default function Library() {
  const { lessons, status, bestScores, scores, genres, genreOf, isAdmin } = useLessons()
  const [params, setParams] = useSearchParams()
  const summary = genreSummary(genres, lessons, scores, bestScores)
  const lastPlayed = scores[0] && lessons.find((l) => l.id === scores[0].lessonId)
  const genre = genreOf(params.get('genre') || lastPlayed?.path || genres[0]?.id)
  const path = genrePath(lessons, genre.id, bestScores)
  const units = groupUnits(path)
  const info = summary.find((s) => s.genre.id === genre.id) || { stars: 0, maxStars: 0, done: 0, total: 0, current: null }
  const credited = genres.filter((g) => g.credit)

  return (
    <div className="learn">
      <div className="genre-chips" role="tablist" aria-label="Genres">
        {summary.map(({ genre: g }) => (
          <button key={g.id} type="button" role="tab" aria-selected={g.id === genre.id} className={`genre-chip${g.id === genre.id ? ' is-on' : ''}`} onClick={() => setParams({ genre: g.id })}>
            <GenreBadge genre={g} size={20} />
            {g.name}
          </button>
        ))}
      </div>

      {status === 'offline' && <p className="banner">Can't reach storage. Showing starter lessons.</p>}

      <section className="path-hero">
        <GenreAvatar genre={genre} size={104} square />
        <div className="path-hero-body">
          <h1>{genre.name}</h1>
          <p className="muted">{genre.tagline ? `${genre.tagline}. ` : ''}{units.length} units, {info.total} lessons, {info.stars} of {info.maxStars} stars.</p>
          <div className="unit-progress" aria-label={`${info.done} of ${info.total} lessons complete`}>
            {units.map((unit) => {
              const done = unit.nodes.filter((n) => n.state === 'done').length
              return (
                <span key={unit.level} style={{ flex: unit.nodes.length }}>
                  <span style={{ width: `${(done / unit.nodes.length) * 100}%` }} />
                </span>
              )
            })}
          </div>
        </div>
        <div className="path-hero-actions">
          {isAdmin && (
            <Link to={`/studio?genre=${genre.id}`} className="btn btn-ghost">
              <EditIcon />
              Edit path
            </Link>
          )}
          {info.current && (
            <Link to={`/play/${info.current.id}`} state={{ from: `/?genre=${genre.id}` }} className="btn btn-color">
              Continue: {info.current.title}
              <ArrowIcon dir="right" />
            </Link>
          )}
        </div>
      </section>

      <PathTrack genre={genre} path={path} empty={`No ${genre.name.toLowerCase()} lessons yet. ${isAdmin ? 'Add some in Studio.' : 'Check back soon.'}`} />

      {credited.length > 0 && (
        <p className="credit">
          Photos:{' '}
          {credited.map((g, i) => (
            <span key={g.id}>
              {g.creditUrl ? <a href={g.creditUrl} target="_blank" rel="noreferrer">{g.credit}</a> : g.credit}
              {i < credited.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
      )}
    </div>
  )
}
