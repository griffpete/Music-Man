import { Link, NavLink } from 'react-router-dom'
import { ChartIcon, GridIcon, HomeIcon, Logo, SlidersIcon } from './Icons'

const items = [
  { to: '/', label: 'Learn', icon: HomeIcon, end: true },
  { to: '/genres', label: 'Genres', icon: GridIcon },
  { to: '/progress', label: 'Progress', icon: ChartIcon },
  { to: '/studio', label: 'Studio', icon: SlidersIcon },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <Link to="/" className="brand">
        <Logo />
        <span>Jam with Hunter</span>
      </Link>
      <nav className="side-nav">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `side-link${isActive ? ' is-active' : ''}`}>
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
