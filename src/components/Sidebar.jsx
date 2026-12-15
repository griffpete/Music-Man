import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { genreSummary } from '../music/game.js'
import { ChartIcon, GridIcon, HeadphonesIcon, HomeIcon, SlidersIcon } from './Icons'
import { GenreBadge } from './GenreIcons'

const items = [
  { to: '/', label: 'Learn', icon: HomeIcon, end: true },
  { to: '/genres', label: 'Genres', icon: GridIcon },
  { to: '/progress', label: 'Progress', icon: ChartIcon },
  { to: '/jams', label: 'Jams', icon: HeadphonesIcon },
  { to: '/studio', label: 'Studio', icon: SlidersIcon, admin: true },
]

export default function Sidebar() {
  const { isAdmin, genres, lessons, scores, bestScores } = useLessons()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const summary = genreSummary(genres, lessons, scores, bestScores)
  const activeGenre = pathname === '/' ? params.get('genre') : null

  return (
    <aside className="sidebar">
      <Link to="/" className="brand">
        <span className="brand-mark">J</span>
        <span>Jam with Hunter</span>
      </Link>
      <nav className="side-nav" aria-label="Main">
        {items.filter((item) => isAdmin || !item.admin).map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `side-link${isActive ? ' is-active' : ''}`}>
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="side-paths">
        <span className="side-heading">Paths</span>
        {summary.map(({ genre, done, total }) => (
          <Link key={genre.id} to={`/?genre=${genre.id}`} className={`side-path${activeGenre === genre.id ? ' is-active' : ''}`}>
            <GenreBadge genre={genre} size={22} />
            <span className="side-path-name">{genre.name}</span>
            <span className="side-count">{done}/{total}</span>
          </Link>
        ))}
      </div>
    </aside>
  )
}
