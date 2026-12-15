import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import Recording from './Recording'
import { GenreBadge } from './GenreIcons'
import { TrashIcon } from './Icons'

const when = (iso) => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

function JamRow({ jam, onDelete, showLesson }) {
  const { genreOf } = useLessons()
  const genre = genreOf(jam.path)
  const [url, setUrl] = useState(null)

  useEffect(() => {
    const next = URL.createObjectURL(jam.blob)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [jam.blob])

  return (
    <div className="jam-row" style={{ '--c': genre.color }}>
      <div className="jam-row-head">
        {showLesson && <GenreBadge genre={genre} size={28} />}
        {showLesson ? <Link to={`/lesson/${jam.lessonId}`} className="jam-title">{jam.title}</Link> : <span className="jam-title">{when(jam.createdAt)}</span>}
        <span className="muted">{showLesson ? `${when(jam.createdAt)} · ` : ''}{jam.key} · {jam.bpm} bpm</span>
        {jam.grade && <span className={`jam-grade grade-${jam.grade}`}>{jam.grade}</span>}
      </div>
      {url && (
        <Recording url={url} seconds={jam.seconds} title={jam.title} color={genre.color} label="Play">
          <button type="button" className="icon-button" aria-label="Delete jam" onClick={() => onDelete(jam.id)}><TrashIcon /></button>
        </Recording>
      )}
    </div>
  )
}

export default function JamList({ jams, onDelete, showLesson, empty }) {
  if (!jams) return null
  if (!jams.length) return <p className="muted">{empty}</p>
  return (
    <div className="jam-list">
      {jams.map((jam) => <JamRow key={jam.id} jam={jam} onDelete={onDelete} showLesson={showLesson} />)}
    </div>
  )
}
