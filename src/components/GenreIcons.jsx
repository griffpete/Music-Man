const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }

const GLYPHS = {
  guitar: (
    <>
      <path d="M13.5 10.5L20 4" {...line} strokeWidth="2.4" />
      <path d="M18.5 2.5l3 3-1.5 1.5-3-3z" fill="currentColor" />
      <path d="M10.6 8.2c1.6-.9 3.9-.6 5 .9 1 1.4.5 3-.6 3.8.3 1.8-.2 3.8-1.7 5.3-2.3 2.3-6 2.6-8.1.5s-1.8-5.8.5-8.1c1.5-1.5 3.4-2 5.3-1.7z" fill="currentColor" />
      <circle cx="10.2" cy="13.8" r="1.7" fill="var(--glyph-hole, rgba(0,0,0,.28))" />
    </>
  ),
  bolt: <path d="M13.5 2L4.5 13.5h6.5L9.5 22l10-12.5H13z" fill="currentColor" />,
  sax: (
    <>
      <path d="M20 2.5l-3.5 1.5V7" {...line} />
      <path d="M16.5 7L10 16.2a3.4 3.4 0 006 3" {...line} strokeWidth="3.6" />
      <path d="M14.4 18.8l4.6-5.6 2.8 2.4-5 4.8z" fill="currentColor" />
      <circle cx="14.6" cy="10.6" r="1.1" fill="currentColor" />
      <circle cx="13" cy="13" r="1.1" fill="currentColor" />
    </>
  ),
  disco: (
    <>
      <path d="M12 2v3" {...line} />
      <circle cx="12" cy="13.5" r="8" fill="currentColor" />
      <path d="M4.5 11h15M4.5 16h15M12 5.5v16M8 6.6c-1.4 4.4-1.4 9.4 0 13.8M16 6.6c1.4 4.4 1.4 9.4 0 13.8" fill="none" stroke="var(--glyph-hole, rgba(0,0,0,.28))" strokeWidth="1.2" />
    </>
  ),
  mic: (
    <>
      <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" />
      <path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7" {...line} />
    </>
  ),
  drum: (
    <>
      <path d="M4 10v7c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5v-7" fill="currentColor" />
      <ellipse cx="12" cy="10" rx="8" ry="3.4" fill="currentColor" />
      <ellipse cx="12" cy="10" rx="6" ry="2" fill="var(--glyph-hole, rgba(0,0,0,.28))" />
      <path d="M7 2.5l4 5M17 2.5l-4 5" {...line} />
    </>
  ),
  note: (
    <>
      <path d="M9 18V5.5l11-2.5v12.5" {...line} strokeWidth="2.2" />
      <path d="M9 5.5l11-2.5v3.5L9 9z" fill="currentColor" />
      <ellipse cx="6.5" cy="18" rx="3" ry="2.4" fill="currentColor" />
      <ellipse cx="17.5" cy="15.5" rx="3" ry="2.4" fill="currentColor" />
    </>
  ),
  flame: <path d="M12 2.5c.5 3.4 4.2 5 5.6 8.4 1.7 4.2-1 9.6-5.6 9.6S5 17.6 6 13.6c.5-2 1.7-3.1 2.4-3.8.1 1.6.8 2.8 2 3.2C9.6 9.3 10.5 5.4 12 2.5z" fill="currentColor" />,
  moon: <path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z" fill="currentColor" />,
  heart: <path d="M12 20.5s-8.5-5.2-8.5-11a4.6 4.6 0 018.5-2.5 4.6 4.6 0 018.5 2.5c0 5.8-8.5 11-8.5 11z" fill="currentColor" />,
  star: <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z" fill="currentColor" />,
  headphones: (
    <>
      <path d="M4 15v-3a8 8 0 0116 0v3" {...line} strokeWidth="2.2" />
      <rect x="3" y="13" width="5" height="8" rx="2" fill="currentColor" />
      <rect x="16" y="13" width="5" height="8" rx="2" fill="currentColor" />
    </>
  ),
  cactus: (
    <>
      <path d="M9.5 21V6a2.5 2.5 0 015 0v15z" fill="currentColor" />
      <path d="M9.5 14H7a2 2 0 01-2-2V9M14.5 12H17a2 2 0 002-2V7" {...line} strokeWidth="2.6" />
      <path d="M6 21h12" {...line} />
    </>
  ),
  wave: <path d="M2 12c2-4 4-4 5 0s3 4 5 0 3-4 5 0 3 4 5 0" {...line} strokeWidth="2.6" />,
}

export const GENRE_ICONS = Object.keys(GLYPHS)

export const DEFAULT_ICONS = { blues: 'guitar', rock: 'bolt', jazz: 'sax', funk: 'disco' }

export const iconOf = (genre) => (GLYPHS[genre.icon] ? genre.icon : DEFAULT_ICONS[genre.id] || 'note')

export function GenreGlyph({ name, size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{GLYPHS[name] || GLYPHS.note}</svg>
  )
}

export function GenreBadge({ genre, size = 28, round }) {
  return (
    <span className={`genre-badge${round ? ' is-round' : ''}`} style={{ width: size, height: size, background: genre.color, borderRadius: round ? '50%' : size * 0.28 }}>
      <GenreGlyph name={iconOf(genre)} size={Math.round(size * 0.62)} />
    </span>
  )
}
