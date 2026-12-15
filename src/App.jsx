import { Navigate, Route, Routes, matchPath, useLocation, useSearchParams } from 'react-router-dom'
import { useLessons } from './state/LessonsContext'
import Topbar from './components/Topbar'
import Sidebar from './components/Sidebar'
import Library from './screens/Library'
import Genres from './screens/Genres'
import Lesson from './screens/Lesson'
import Player from './screens/Player'
import Score from './screens/Score'
import Progress from './screens/Progress'
import Jams from './screens/Jams'
import Studio from './screens/Studio'
import PathBuilder from './screens/PathBuilder'

function useActiveGenre() {
  const { lessons, scores, genres, draft } = useLessons()
  const { pathname, state } = useLocation()
  const [params] = useSearchParams()
  const pathOf = (id) => (id === 'preview' ? draft?.path : lessons.find((l) => l.id === id)?.path)
  const lastPlayed = scores[0] && pathOf(scores[0].lessonId)
  const lessonId = matchPath('/lesson/:id', pathname)?.params.id || matchPath('/play/:id', pathname)?.params.id
  let id = null
  if (pathname === '/') id = params.get('genre') || lastPlayed || genres[0]?.id
  else if (lessonId) id = pathOf(lessonId)
  else if (pathname === '/score') id = pathOf(state?.lessonId)
  else if (pathname === '/studio') id = params.get('genre') || genres[0]?.id
  else if (pathname.startsWith('/studio/')) id = draft?.path
  return genres.find((g) => g.id === id) || null
}

export default function App() {
  const { isAdmin } = useLessons()
  const genre = useActiveGenre()
  const admin = (element) => (isAdmin ? element : <Navigate to="/" replace />)
  return (
    <div className="shell" data-genre={genre?.id} style={genre ? { '--g': genre.color } : undefined}>
      <Sidebar />
      <main className="main">
        <Topbar />
        <Routes>
          <Route path="/" element={<Library />} />
          <Route path="/genres" element={<Genres />} />
          <Route path="/lesson/:id" element={<Lesson />} />
          <Route path="/play/:id" element={<Player />} />
          <Route path="/score" element={<Score />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/jams" element={<Jams />} />
          <Route path="/studio" element={admin(<PathBuilder />)} />
          <Route path="/studio/:id" element={admin(<Studio />)} />
          <Route path="*" element={<Library />} />
        </Routes>
      </main>
    </div>
  )
}
