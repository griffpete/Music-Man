import { Link } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { genreSummary } from '../music/game.js'
import { gradeFor } from '../music/theory.js'
import { GenreAvatar } from '../components/Game'
import { PlayIcon, StarIcon } from '../components/Icons'

export default function Genres() {
  const { lessons, scores, bestScores, genres } = useLessons()
  const summary = genreSummary(genres, lessons, scores, bestScores)

  return (
    <section className="page">
      <h1 className="page-title">Genres</h1>
      <div className="genre-grid">
        {summary.map(({ genre, done, total, stars, maxStars, sessions, average, xp, current }) => (
          <div key={genre.id} className="genre-card" style={{ '--c': genre.color, '--s': genre.shade, '--soft': genre.soft }}>
            <div className="genre-card-top">
              <GenreAvatar genre={genre} size={112} ring={4} />
              <div>
                <h2>{genre.name}</h2>
                <p className="muted">{genre.tagline}</p>
              </div>
            </div>
            <div className="genre-progress">
              <div className="xp-track tinted"><div style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
              <span>{done}/{total}</span>
            </div>
            <div className="genre-facts">
              <span className="star-count"><StarIcon size={14} />{stars}/{maxStars}</span>
              <span><strong>{sessions}</strong> sessions</span>
              <span><strong>{xp}</strong> XP</span>
              <span>Average <strong>{average === null ? '–' : gradeFor(average)}</strong></span>
            </div>
            <div className="genre-actions">
              <Link to={`/?genre=${genre.id}`} className="btn btn-ghost">View path</Link>
              {current && (
                <Link to={`/play/${current.id}`} state={{ from: '/genres' }} className="btn btn-color">
                  <PlayIcon size={14} />
                  {current.title}
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
