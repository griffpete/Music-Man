import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'

export default function Account({ title = 'Sign in' }) {
  const { session, auth } = useLessons()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState({ text: '', bad: false })
  const [busy, setBusy] = useState(false)

  if (!session.ready) return null

  if (session.user) {
    return (
      <section className="panel account">
        <h1>{session.user.email}</h1>
        {session.isAdmin && <Link to="/studio" className="pill lift">Open Studio</Link>}
        <button type="button" className="pill lift" onClick={() => auth.signOut()}>Sign out</button>
      </section>
    )
  }

  const submit = (action) => async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      if (action === 'up') {
        const result = await auth.signUp(email, password)
        setMessage({ text: result?.session ? '' : 'Check your email to confirm.', bad: false })
      } else {
        await auth.signIn(email, password)
      }
    } catch (error) {
      setMessage({ text: error.message || 'That did not work.', bad: true })
    }
    setBusy(false)
  }

  return (
    <form className="panel account" onSubmit={submit('in')}>
      <h1>{title}</h1>
      <label className="field">
        <span className="field-label">Email</span>
        <input className="text-input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        <span className="field-label">Password</span>
        <input className="text-input" type="password" autoComplete="current-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {message.text && <p className={`note${message.bad ? ' is-bad' : ''}`}>{message.text}</p>}
      <div className="actions">
        <button type="submit" className="pill is-primary lift" disabled={busy}>Sign in</button>
        <button type="button" className="pill lift" disabled={busy} onClick={submit('up')}>Create account</button>
      </div>
    </form>
  )
}
