import { Link, useSearchParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { genrePath, genreSummary } from '../music/game.js'
import { EditIcon, PlayIcon } from '../components/Icons'
import PathTrack from '../components/PathTrack'
import { GenreAvatar, Rail, Stars } from '../components/Game'

export default function Library() {
  const { lessons, status, bestScores, scores, genres, genreOf, isAdmin } = useLessons()
  const [params, setParams] = useSearchParams()
  const summary = genreSummary(genres, lessons, scores, bestScores)
  const lastPlayed = scores[0] && lessons.find((l) => l.id === scores[0].lessonId)
  const genre = genreOf(params.get('genre') || lastPlayed?.path || genres[0]?.id)
  const path = genrePath(lessons, genre.id, bestScores)
  const info = summary.find((s) => s.genre.id === genre.id) || { stars: 0, maxStars: 0, done: 0, total: 0, current: null }
  const credited = genres.filter((g) => g.credit)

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
          <div className="banner-actions">
            {isAdmin && (
              <Link to={`/studio?genre=${genre.id}`} className="btn btn-clear">
                <EditIcon />
                Edit path
              </Link>
            )}
            {info.current && (
              <Link to={`/play/${info.current.id}`} state={{ from: `/?genre=${genre.id}` }} className="btn btn-white">
                <PlayIcon size={14} />
                Continue
              </Link>
            )}
          </div>
        </div>

        <PathTrack genre={genre} path={path} empty={`No ${genre.name.toLowerCase()} lessons yet. ${isAdmin ? 'Add some in Studio.' : 'Check back soon.'}`} />

        {credited.length > 0 && <p className="credit">
          Photos:{' '}
          {credited.map((g, i) => (
            <span key={g.id}>
              {g.creditUrl ? <a href={g.creditUrl} target="_blank" rel="noreferrer">{g.credit}</a> : g.credit}
              {i < credited.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>}
      </section>
      <Rail />
    </div>
  )
}
