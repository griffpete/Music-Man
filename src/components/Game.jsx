import { useState } from 'react'
import { StarIcon } from './Icons'
import { GenreBadge, GenreGlyph, iconOf } from './GenreIcons'

export function GenreAvatar({ genre, size = 64, ring, square }) {
  const [failed, setFailed] = useState(false)
  const photo = genre.image && !failed
  const badge = Math.round(size * 0.34)
  return (
    <span className="avatar-wrap">
      <span
        className={`avatar-photo${square ? ' is-square' : ''}`}
        style={{ width: size, height: size, background: genre.color, boxShadow: ring ? `0 0 0 3px var(--bg), 0 0 0 ${3 + ring}px ${genre.color}` : undefined }}
      >
        {photo && <img src={genre.image} alt="" loading="lazy" onError={() => setFailed(true)} />}
        {!photo && <span className="avatar-letter"><GenreGlyph name={iconOf(genre)} size={Math.round(size * 0.5)} /></span>}
      </span>
      {photo && size >= 56 && (
        <span className="avatar-badge" style={{ right: square ? -6 : size * 0.02, bottom: square ? -6 : size * 0.02 }}>
          <GenreBadge genre={genre} size={badge} round />
        </span>
      )}
    </span>
  )
}

export function Stars({ count, size = 16 }) {
  return (
    <span className="stars" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= count ? 'is-on' : ''}><StarIcon size={size} /></span>
      ))}
    </span>
  )
}

export function Ring({ value, size = 64, stroke = 8, color = 'var(--green)', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="ring-mini" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${Math.min(1, value) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-mini-label">{children}</span>
    </span>
  )
}
