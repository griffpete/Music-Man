import { Link, NavLink } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { Logo, UserIcon } from './Icons'

const navClass = ({ isActive }) => `nav-item${isActive ? ' is-active' : ''}`

export default function Header() {
  const { requiresAuth, session } = useLessons()
  return (
    <header className="header">
      <Link to="/" className="brand">
        <Logo />
        <span>fours</span>
      </Link>
      <div className="header-right">
        <nav className="nav">
          <NavLink to="/" end className={navClass}>Play</NavLink>
          {(!requiresAuth || session.isAdmin) && <NavLink to="/studio" className={navClass}>Studio</NavLink>}
        </nav>
        {requiresAuth && (
          <NavLink to="/account" className={({ isActive }) => `nav-account lift${isActive ? ' is-active' : ''}`} aria-label={session.user ? 'Account' : 'Sign in'}>
            <UserIcon />
          </NavLink>
        )}
      </div>
    </header>
  )
}
