import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { CheckIcon, ShieldIcon, UserIcon } from './Icons'

const ROLES = [
  { id: 'user', name: 'User', detail: 'Learn and play', icon: UserIcon },
  { id: 'admin', name: 'Admin', detail: 'Build paths in Studio', icon: ShieldIcon },
]

export default function Account() {
  const { role, setRole } = useLessons()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => !box.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const current = ROLES.find((r) => r.id === role) || ROLES[0]
  const Icon = current.icon

  const pick = (id) => {
    setRole(id)
    setOpen(false)
    navigate(id === 'admin' ? '/studio' : '/')
  }

  return (
    <div className="account" ref={box}>
      <button type="button" className={`account-button is-${role}`} aria-label={`Signed in as ${current.name}. Switch`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon />
        <span>{current.name}</span>
      </button>
      {open && (
        <div className="account-menu" role="menu">
          {ROLES.map(({ id, name, detail, icon: RoleIcon }) => (
            <button key={id} type="button" role="menuitemradio" aria-checked={role === id} className={`account-item${role === id ? ' is-on' : ''}`} onClick={() => pick(id)}>
              <span className={`account-icon is-${id}`}><RoleIcon size={18} /></span>
              <span className="account-text">
                <strong>{name}</strong>
                <small>{detail}</small>
              </span>
              {role === id && <CheckIcon size={18} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
