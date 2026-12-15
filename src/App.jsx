import { Navigate, Route, Routes } from 'react-router-dom'
import { useLessons } from './state/LessonsContext'
import Account from './components/Account'
import Sidebar from './components/Sidebar'
import Library from './screens/Library'
import Genres from './screens/Genres'
import Lesson from './screens/Lesson'
import Player from './screens/Player'
import Score from './screens/Score'
import Progress from './screens/Progress'
import Studio from './screens/Studio'
import PathBuilder from './screens/PathBuilder'

export default function App() {
  const { isAdmin } = useLessons()
  const admin = (element) => (isAdmin ? element : <Navigate to="/" replace />)
  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        <div className="topbar">
          <Account />
        </div>
        <Routes>
          <Route path="/" element={<Library />} />
          <Route path="/genres" element={<Genres />} />
          <Route path="/lesson/:id" element={<Lesson />} />
          <Route path="/play/:id" element={<Player />} />
          <Route path="/score" element={<Score />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/studio" element={admin(<PathBuilder />)} />
          <Route path="/studio/:id" element={admin(<Studio />)} />
          <Route path="*" element={<Library />} />
        </Routes>
      </main>
    </div>
  )
}
