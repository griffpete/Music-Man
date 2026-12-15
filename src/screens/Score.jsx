import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { DIMENSIONS } from '../music/theory.js'
import { genrePath, starsFor } from '../music/game.js'
import { Stars } from '../components/Game'
import { SkillBars } from '../components/Bits'
import { PauseIcon, PlayIcon } from '../components/Icons'

const CIRCUMFERENCE = 2 * Math.PI * 100

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function Recording({ url, seconds, title, color }) {
  const audio = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const length = seconds || 0

  useEffect(() => {
    const player = new Audio(url)
    player.ontimeupdate = () => setTime(player.currentTime)
    player.onended = () => {
      setPlaying(false)
      setTime(0)
    }
    audio.current = player
    return () => player.pause()
  }, [url])

  const toggle = () => {
    if (playing) audio.current.pause()
    else audio.current.play()
    setPlaying(!playing)
  }

  const seek = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    audio.current.currentTime = ((e.clientX - box.left) / box.width) * length
    setTime(audio.current.currentTime)
  }

  return (
    <div className="recording" style={{ '--c': color }}>
      <button type="button" className="recording-play" aria-label={playing ? 'Pause' : 'Play recording'} onClick={toggle}>
        {playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
      </button>
      <div className="recording-body">
        <div className="recording-head">
          <strong>Your recording</strong>
          <span className="muted">{clock(time)} / {clock(length)}</span>
        </div>
        <div className="recording-bar" onClick={seek}>
          <span style={{ width: `${Math.min(100, (time / (length || 1)) * 100)}%` }} />
        </div>
      </div>
      <a className="btn btn-ghost" href={url} download={`${title || 'jam'}.webm`}>Save</a>
    </div>
  )
}

export default function Score() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { lessons, bestScores, genreOf } = useLessons()
  if (!state?.result) return <Navigate to="/" replace />
  const { result, lessonId, from, takeUrl, takeSeconds } = state
  const lesson = lessons.find((l) => l.id === lessonId)
  const path = lesson ? genrePath(lessons, lesson.path, bestScores) : []
  const next = path[path.findIndex((n) => n.lesson.id === lessonId) + 1]?.lesson
  const genre = genreOf(lesson?.path)
  const stars = starsFor(result.overall)

  const skills = Object.entries(result.dims).map(([id, value]) => ({ id, name: DIMENSIONS[id], value }))

  return (
    <section className="score">
      <div className="celebrate" style={{ '--c': genre.color }}>
        {stars > 0 && <div className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>}
        <h1>{stars === 3 ? 'Perfect jam!' : stars > 0 ? 'Lesson complete!' : result.total ? 'Keep practicing' : 'No notes heard'}</h1>
        <Stars count={stars} size={44} />
      </div>
      <div className="score-top">
        <div className="ring">
          <svg width="240" height="240" viewBox="0 0 240 240" aria-hidden="true">
            <circle cx="120" cy="120" r="100" fill="none" stroke="var(--surface-2)" strokeWidth="16" />
            <circle
              cx="120" cy="120" r="100" fill="none" stroke="var(--student)" strokeWidth="16" strokeLinecap="round"
              strokeDasharray={`${(result.overall / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            />
          </svg>
          <div className="ring-label">
            <h1 className={`grade-${result.grade}`}>{result.grade}</h1>
            <span className="muted" style={{ fontSize: 15 }}>{result.overall}%</span>
          </div>
        </div>
        <div className="score-side">
          <div className="xp">+{result.xp} XP</div>
          <SkillBars skills={skills} />
        </div>
      </div>

      {takeUrl && <Recording url={takeUrl} seconds={takeSeconds} title={lesson?.title} color={genre.color} />}

      <div className="tips">
        {result.tips.map((tip) => (
          <div key={tip} className="tip">
            <span className="avatar">H</span>
            <p>{tip}</p>
          </div>
        ))}
      </div>

      <div className="stats">
        <div className="stat"><strong>{result.total}</strong><span className="muted">Notes</span></div>
        <div className="stat"><strong style={{ color: 'var(--student)' }}>{result.good}</strong><span className="muted">Good notes</span></div>
        <div className="stat"><strong>{result.best}</strong><span className="muted">Best run</span></div>
      </div>

      <div className="turns">
        {result.turns.map((turn) => (
          <div key={turn.label} className="turn-row">
            <span className="muted">{turn.label}</span>
            <div className="turn-notes">
              {turn.notes.map((note, i) => (
                <span key={i} className={`note-chip${note.ok ? ' is-in' : ''}${note.chordTone ? ' is-tone' : ''}`}>{note.name}</span>
              ))}
            </div>
            <span className="turn-percent">{turn.echo !== null && turn.echo !== undefined ? `${turn.echo}%` : turn.percent === null ? '–' : `${turn.percent}%`}</span>
          </div>
        ))}
      </div>

      <div className="actions">
        <button type="button" className="btn btn-ghost" onClick={() => navigate(`/play/${lessonId}`, { state: { from, autoplay: true } })}>Try again</button>
        {next && stars > 0 ? (
          <button type="button" className="btn btn-color" style={{ '--c': genre.color, '--s': genre.shade }} onClick={() => navigate(`/lesson/${next.id}`)}>Continue</button>
        ) : (
          <button type="button" className="btn btn-color" style={{ '--c': genre.color, '--s': genre.shade }} onClick={() => navigate(lesson ? `/?genre=${lesson.path}` : '/')}>Back to path</button>
        )}
      </div>
    </section>
  )
}
