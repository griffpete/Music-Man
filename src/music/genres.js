const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=480&h=480&q=70`

export const DEFAULT_GENRES = [
  {
    id: 'blues', name: 'Blues', tagline: 'Where every guitarist starts', icon: 'guitar', color: '#2f6fed', shade: '#1f53c0',
    image: photo('1499314722718-0827eb4deb71'), credit: 'César Guadarrama Cantú', creditUrl: 'https://unsplash.com/photos/man-playing-saxophone-1FlHdAg6Mzs',
  },
  {
    id: 'rock', name: 'Rock', tagline: 'Big riffs, bigger bends', icon: 'bolt', color: '#e5484d', shade: '#b8363a',
    image: photo('1500223549-887be537a3a2'), credit: 'Harry Knight', creditUrl: 'https://unsplash.com/photos/OYjRGPStC5w',
  },
  {
    id: 'jazz', name: 'Jazz', tagline: 'Speak the language of the changes', icon: 'sax', color: '#7c4dcc', shade: '#5f37a6',
    image: photo('1490915829216-3f2347b1e830'), credit: 'AJ Garcia', creditUrl: 'https://unsplash.com/photos/greyscale-photo-of-man-playing-electric-guitar-on-stage-Io89_xzWFp0',
  },
  {
    id: 'funk', name: 'Funk', tagline: 'Rhythm first, always', icon: 'disco', color: '#e08a00', shade: '#b56f00',
    image: photo('1512404871764-1cf03a297841'), credit: 'Andy Lee', creditUrl: 'https://unsplash.com/photos/man-playing-as-electric-bass-guitar-FuDKEwFLsQU',
  },
]


export const COLORS = [
  { color: '#2f6fed', shade: '#1f53c0' },
  { color: '#e5484d', shade: '#b8363a' },
  { color: '#7c4dcc', shade: '#5f37a6' },
  { color: '#e08a00', shade: '#b56f00' },
  { color: '#2f9e5f', shade: '#237a49' },
  { color: '#0f9bb0', shade: '#0b7a8b' },
  { color: '#d6409f', shade: '#a8327d' },
  { color: '#4a5568', shade: '#2d3748' },
]

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'genre'

export const blankGenre = (genres) => {
  const used = new Set(genres.map((g) => g.color))
  const pick = COLORS.find((c) => !used.has(c.color)) || COLORS[genres.length % COLORS.length]
  return { id: '', name: '', tagline: '', icon: 'note', ...pick, image: '', credit: '', creditUrl: '', units: {}, position: genres.length }
}

export const genreId = (name, genres) => {
  const base = slug(name)
  let id = base
  for (let n = 2; genres.some((g) => g.id === id); n++) id = `${base}-${n}`
  return id
}

export const normalizeGenre = (genre, index = 0) => ({
  ...genre,
  tagline: genre.tagline || '',
  icon: genre.icon || '',
  image: genre.image || '',
  credit: genre.credit || '',
  creditUrl: genre.creditUrl || '',
  units: genre.units || {},
  position: Number.isFinite(genre.position) ? genre.position : index,
})

export const sortGenres = (genres) => [...genres].sort((a, b) => a.position - b.position)

export const defaultGenres = () => DEFAULT_GENRES.map(normalizeGenre)

export const fallbackGenre = (id) => ({ id, name: id ? id[0].toUpperCase() + id.slice(1) : 'Lessons', tagline: '', icon: '', ...COLORS[7], image: '', credit: '', creditUrl: '', units: {}, position: 999 })
