import { Route, Routes } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Library from './screens/Library'
import Genres from './screens/Genres'
import Lesson from './screens/Lesson'
import Player from './screens/Player'
import Score from './screens/Score'
import Progress from './screens/Progress'
import Studio from './screens/Studio'

export default function App() {
  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        <Routes>
          <Route path="/" element={<Library />} />
          <Route path="/genres" element={<Genres />} />
          <Route path="/lesson/:id" element={<Lesson />} />
          <Route path="/play/:id" element={<Player />} />
          <Route path="/score" element={<Score />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/studio/:id" element={<Studio />} />
          <Route path="*" element={<Library />} />
        </Routes>
      </main>
    </div>
  )
}
