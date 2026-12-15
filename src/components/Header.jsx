import { Link, NavLink } from 'react-router-dom'
import { Logo } from './Icons'

const navClass = ({ isActive }) => `nav-item${isActive ? ' is-active' : ''}`

export default function Header() {
  return (
    <header className="header">
      <Link to="/" className="brand">
        <Logo />
        <span>fours</span>
      </Link>
      <nav className="nav">
        <NavLink to="/" end className={navClass}>Play</NavLink>
        <NavLink to="/studio" className={navClass}>Studio</NavLink>
      </nav>
    </header>
  )
}
